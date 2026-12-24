import type {
  ApplicantProfile,
  ClassifiedDocument,
  DocumentType,
  ValidationCheck,
} from "../types";
import { DOCUMENT_LABELS } from "../types";
import { formatINR, isValidPan, similarity, toNumber } from "./utils";

const REQUIRED_DOCS: DocumentType[] = [
  "PAN",
  "AADHAAR",
  "SALARY_SLIP",
  "EMPLOYMENT_LETTER",
  "BANK_STATEMENT",
  "LOAN_FORM",
];

function namesFromDocs(docs: ClassifiedDocument[]): { source: string; value: string }[] {
  const out: { source: string; value: string }[] = [];
  for (const d of docs) {
    const n = d.fields.name || d.fields.accountHolder || d.fields.applicantName;
    if (n) out.push({ source: DOCUMENT_LABELS[d.predictedType], value: n.toUpperCase() });
  }
  return out;
}

export function runValidations(
  docs: ClassifiedDocument[],
  profile: ApplicantProfile
): ValidationCheck[] {
  const checks: ValidationCheck[] = [];
  const present = new Set(docs.map((d) => d.predictedType));

  // 1. Completeness ---------------------------------------------------------
  const missing = REQUIRED_DOCS.filter((t) => !present.has(t));
  checks.push({
    id: "completeness",
    label: "All required documents present",
    category: "COMPLETENESS",
    severity: missing.length === 0 ? "pass" : missing.length <= 1 ? "warn" : "fail",
    detail:
      missing.length === 0
        ? "All six required documents were submitted and classified."
        : `Missing: ${missing.map((m) => DOCUMENT_LABELS[m]).join(", ")}.`,
    evidence: REQUIRED_DOCS.map((t) => ({
      source: DOCUMENT_LABELS[t],
      value: present.has(t) ? "received" : "missing",
    })),
  });

  // 2. Name consistency -----------------------------------------------------
  const names = namesFromDocs(docs);
  let minPair = 1;
  for (let i = 0; i < names.length; i++)
    for (let j = i + 1; j < names.length; j++)
      minPair = Math.min(minPair, similarity(names[i].value, names[j].value));
  checks.push({
    id: "name-consistency",
    label: "Applicant name matches across documents",
    category: "IDENTITY",
    severity: minPair >= 0.95 ? "pass" : minPair >= 0.82 ? "warn" : "fail",
    detail:
      minPair >= 0.95
        ? "Name is consistent across all identity and financial documents."
        : `Name variation detected (closest-pair match ${(minPair * 100).toFixed(0)}%). Manual confirmation advised.`,
    evidence: names,
  });

  // 3. PAN validity + consistency ------------------------------------------
  const panValues = docs
    .map((d) => ({ source: DOCUMENT_LABELS[d.predictedType], value: (d.fields.pan || "").toUpperCase() }))
    .filter((p) => p.value);
  const distinctPan = new Set(panValues.map((p) => p.value));
  const panValid = isValidPan(profile.pan);
  checks.push({
    id: "pan-check",
    label: "PAN is valid and consistent",
    category: "IDENTITY",
    severity: !panValid ? "fail" : distinctPan.size > 1 ? "warn" : "pass",
    detail: !panValid
      ? `PAN "${profile.pan}" does not match the expected format AAAAA9999A.`
      : distinctPan.size > 1
        ? "PAN differs between documents."
        : "PAN is well-formed and identical across documents.",
    evidence: panValues,
  });

  // 4. DOB consistency ------------------------------------------------------
  const dobs = docs
    .map((d) => ({ source: DOCUMENT_LABELS[d.predictedType], value: d.fields.dob || "" }))
    .filter((x) => x.value);
  const distinctDob = new Set(dobs.map((x) => x.value));
  checks.push({
    id: "dob-check",
    label: "Date of birth matches across identity documents",
    category: "IDENTITY",
    severity: distinctDob.size <= 1 ? "pass" : "fail",
    detail:
      distinctDob.size <= 1
        ? "Date of birth is consistent on PAN and Aadhaar."
        : "Date of birth differs between identity documents.",
    evidence: dobs,
  });

  // 5. Income consistency (declared vs slip vs bank) -----------------------
  const slip = profile.netMonthlyIncomeSlip;
  const bank = profile.avgBankCredits;
  const declared = profile.declaredMonthlyIncome;
  const refs = [slip, bank].filter((x) => x > 0);
  const verified = refs.length ? Math.max(...refs) : 0;
  const ratio = verified > 0 ? declared / verified : 1;
  checks.push({
    id: "income-consistency",
    label: "Declared income is supported by salary slip and bank credits",
    category: "INCOME",
    severity: ratio <= 1.15 ? "pass" : ratio <= 1.4 ? "warn" : "fail",
    detail:
      ratio <= 1.15
        ? "Declared income is corroborated by verified sources."
        : `Declared income is ${(ratio * 100 - 100).toFixed(0)}% above the strongest verified figure.`,
    evidence: [
      { source: "Declared (loan form)", value: formatINR(declared) },
      { source: "Salary slip (net pay)", value: formatINR(slip) },
      { source: "Bank avg credits", value: formatINR(bank) },
    ],
  });

  // 6. Employer consistency (slip vs letter) -------------------------------
  const slipDoc = docs.find((d) => d.predictedType === "SALARY_SLIP");
  const empDoc = docs.find((d) => d.predictedType === "EMPLOYMENT_LETTER");
  if (slipDoc && empDoc) {
    const sim = similarity(slipDoc.fields.employer || "", empDoc.fields.employer || "");
    checks.push({
      id: "employer-consistency",
      label: "Employer matches between salary slip and employment letter",
      category: "EMPLOYMENT",
      severity: sim >= 0.9 ? "pass" : "warn",
      detail:
        sim >= 0.9
          ? "Employer name is consistent across employment documents."
          : "Employer name differs between the salary slip and the employment letter.",
      evidence: [
        { source: "Salary slip", value: slipDoc.fields.employer || "—" },
        { source: "Employment letter", value: empDoc.fields.employer || "—" },
      ],
    });
  }

  // 7. Salary remitter matches employer ------------------------------------
  const bankDoc = docs.find((d) => d.predictedType === "BANK_STATEMENT");
  if (bankDoc && (slipDoc || empDoc)) {
    const employer = (slipDoc?.fields.employer || empDoc?.fields.employer || "").split(" ")[0];
    const remitter = bankDoc.fields.salaryCreditRemitter || "";
    const sim = similarity(employer, remitter.split(" ")[0] || "");
    checks.push({
      id: "remitter-consistency",
      label: "Salary is credited by the stated employer",
      category: "INCOME",
      severity: sim >= 0.7 ? "pass" : "fail",
      detail:
        sim >= 0.7
          ? "Recurring salary credit originates from the declared employer."
          : `Salary credited by "${remitter}", which does not match employer "${slipDoc?.fields.employer || empDoc?.fields.employer}".`,
      evidence: [
        { source: "Employer", value: slipDoc?.fields.employer || empDoc?.fields.employer || "—" },
        { source: "Bank remitter", value: remitter || "—" },
      ],
    });
  }

  // 8. Employment tenure ----------------------------------------------------
  checks.push({
    id: "tenure-check",
    label: "Employment tenure meets minimum stability",
    category: "EMPLOYMENT",
    severity:
      profile.employmentTenureMonths >= 12
        ? "pass"
        : profile.employmentTenureMonths >= 6
          ? "warn"
          : "fail",
    detail: `Current employment tenure is ${profile.employmentTenureMonths} month(s).`,
    evidence: [
      { source: "Employment letter", value: `${profile.employmentTenureMonths} months` },
    ],
  });

  // 9. OCR confidence floor -------------------------------------------------
  const lowConf = docs.filter((d) => d.ocrConfidence < 0.8);
  checks.push({
    id: "ocr-quality",
    label: "OCR confidence above quality threshold",
    category: "COMPLETENESS",
    severity: lowConf.length === 0 ? "pass" : "warn",
    detail:
      lowConf.length === 0
        ? "Every document was read with high OCR confidence (≥ 80%)."
        : `${lowConf.length} document(s) read below the 80% confidence floor and may need a re-scan.`,
    evidence: docs.map((d) => ({
      source: d.fileName,
      value: `${(d.ocrConfidence * 100).toFixed(0)}%`,
    })),
  });

  return checks;
}

export { REQUIRED_DOCS, toNumber };

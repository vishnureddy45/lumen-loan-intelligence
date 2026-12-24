import type { ApplicantProfile, ClassifiedDocument, DocumentType } from "../types";
import { ageFromDob, titleCase, toNumber } from "./utils";

function find(docs: ClassifiedDocument[], type: DocumentType) {
  return docs.find((d) => d.predictedType === type);
}

/**
 * Consolidates structured fields from every classified document into a single
 * applicant profile. Falls back gracefully when a document is missing so that
 * downstream completeness checks can flag the gap.
 */
export function extractProfile(docs: ClassifiedDocument[]): ApplicantProfile {
  const pan = find(docs, "PAN");
  const aadhaar = find(docs, "AADHAAR");
  const slip = find(docs, "SALARY_SLIP");
  const emp = find(docs, "EMPLOYMENT_LETTER");
  const bank = find(docs, "BANK_STATEMENT");
  const form = find(docs, "LOAN_FORM");

  const dob = pan?.fields.dob || aadhaar?.fields.dob || "";
  const fullNameRaw =
    form?.fields.applicantName || pan?.fields.name || aadhaar?.fields.name || "Unknown Applicant";

  const empType = (emp?.fields.employmentType || "SALARIED").toUpperCase();
  const employmentType: ApplicantProfile["employmentType"] =
    empType === "SELF_EMPLOYED" || empType === "CONTRACT"
      ? (empType as ApplicantProfile["employmentType"])
      : "SALARIED";

  return {
    fullName: titleCase(fullNameRaw),
    dob,
    age: dob ? ageFromDob(dob) : 0,
    pan: (form?.fields.pan || pan?.fields.pan || "").toUpperCase(),
    aadhaarMasked: aadhaar?.fields.aadhaar || "—",
    address: aadhaar?.fields.address || "—",
    employer: slip?.fields.employer || emp?.fields.employer || "—",
    designation: slip?.fields.designation || emp?.fields.designation || "—",
    employmentType,
    employmentTenureMonths: toNumber(emp?.fields.tenureMonths),
    netMonthlyIncomeSlip: toNumber(slip?.fields.netPay),
    avgBankCredits: toNumber(bank?.fields.avgMonthlyCredits),
    avgBankBalance: toNumber(bank?.fields.avgMonthlyBalance),
    declaredMonthlyIncome: toNumber(form?.fields.declaredMonthlyIncome),
    existingMonthlyEMIs: toNumber(form?.fields.existingEMIs),
    creditScore: toNumber(form?.fields.creditScore),
    loanAmount: toNumber(form?.fields.loanAmount),
    loanTenureMonths: toNumber(form?.fields.loanTenureMonths) || 48,
    loanPurpose: form?.fields.loanPurpose || "—",
    annualInterestRate: 12.5,
  };
}

import type { ClassifiedDocument, DocumentType, SourceDocument } from "../types";
import { classifyDocument } from "./classify";
import { clamp, isValidPan, uid } from "./utils";

// ---------------------------------------------------------------------------
// Ingestion: turns a dropped/selected file into a classified document.
// In production the raw bytes go to PaddleOCR/Tesseract; here we treat the file
// text as the OCR transcript and parse structured fields from it with the same
// field schema the synthetic personas use.
// ---------------------------------------------------------------------------

/** Pull the first value that follows one of the given labels (`Label: value`). */
function label(text: string, labels: string[]): string {
  for (const l of labels) {
    // Separator optional so both "Label: value" and table-cell "Label value" parse.
    const re = new RegExp(`^\\s*${l}\\s*[:\\-]?\\s+(.+?)\\s*$`, "im");
    const m = text.match(re);
    if (m && m[1]) return m[1].trim();
  }
  return "";
}

/** First capture group of the first matching pattern. */
function grab(text: string, patterns: RegExp[]): string {
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) return m[1].trim();
  }
  return "";
}

const PAN_PATTERN = /\b([A-Z]{5}[0-9]{4}[A-Z])\b/;
const PAN_LOOSE = /PAN\s*(?:No\.?|Number)?\s*[:\-]?\s*([A-Z0-9]{8,12})/i;
// A standalone uppercase alphanumeric code on its own line (letters + digits),
// e.g. a PAN printed on a card without a label.
const STANDALONE_CODE = /^((?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{8,12})$/m;
const DOB_PATTERN = /(\d{2}\/\d{2}\/\d{4})/;
const AADHAAR_PATTERN = /((?:X{4}|\d{4})\s+(?:X{4}|\d{4})\s+\d{4})/i;

const FIELD_SCHEMA: Record<Exclude<DocumentType, "UNKNOWN">, string[]> = {
  PAN: ["name", "pan", "dob", "fatherName"],
  AADHAAR: ["name", "aadhaar", "dob", "gender", "address"],
  SALARY_SLIP: ["name", "employer", "designation", "month", "grossPay", "deductions", "netPay", "pan"],
  EMPLOYMENT_LETTER: ["name", "employer", "designation", "dateOfJoining", "employmentType", "annualCTC", "tenureMonths"],
  BANK_STATEMENT: ["accountHolder", "bank", "accountNumberMasked", "period", "avgMonthlyBalance", "avgMonthlyCredits", "salaryCreditRemitter"],
  LOAN_FORM: ["applicantName", "pan", "declaredMonthlyIncome", "existingEMIs", "loanAmount", "loanTenureMonths", "loanPurpose", "creditScore"],
};

function parseFields(type: DocumentType, text: string): { fields: Record<string, string>; coverage: number } {
  const f: Record<string, string> = {};

  switch (type) {
    case "PAN":
      f.name = label(text, ["Name"]);
      f.pan = grab(text, [PAN_PATTERN, PAN_LOOSE, STANDALONE_CODE]);
      f.dob = grab(text, [DOB_PATTERN]);
      f.fatherName = label(text, ["Father's Name", "Fathers Name", "Father Name", "Father"]);
      break;
    case "AADHAAR":
      f.name = label(text, ["Name"]);
      f.aadhaar = grab(text, [AADHAAR_PATTERN]) || label(text, ["Aadhaar", "Aadhaar Number"]);
      f.dob = grab(text, [DOB_PATTERN]) || label(text, ["DOB", "Date of Birth"]);
      f.gender = grab(text, [/Gender\s*[:\-]?\s*(MALE|FEMALE|OTHER)/i]);
      f.address = label(text, ["Address"]);
      break;
    case "SALARY_SLIP":
      f.name = label(text, ["Employee Name", "Employee", "Name"]);
      f.employer = label(text, ["Employer", "Company"]);
      f.designation = label(text, ["Designation", "Role"]);
      f.month = label(text, ["Payslip Month", "Month", "Pay Period"]);
      f.grossPay = label(text, ["Gross Pay", "Gross Salary", "Gross"]);
      f.deductions = label(text, ["Total Deductions", "Net Deductions"]);
      f.netPay = label(text, ["Net Pay", "Net Salary", "Take Home"]);
      f.pan = grab(text, [PAN_PATTERN, PAN_LOOSE]);
      break;
    case "EMPLOYMENT_LETTER":
      f.name = label(text, ["Employee Name", "Name"]);
      f.employer = label(text, ["Employer", "Company"]);
      f.designation = label(text, ["Designation", "Role"]);
      f.dateOfJoining = label(text, ["Date of Joining", "Joining Date", "DOJ"]);
      f.employmentType = label(text, ["Employment Type", "Type"]).toUpperCase().replace(/\s+/g, "_");
      f.annualCTC = label(text, ["Annual CTC", "CTC"]);
      f.tenureMonths = label(text, ["Tenure Months", "Tenure", "Months of Service"]);
      break;
    case "BANK_STATEMENT":
      f.accountHolder = label(text, ["Account Holder", "Holder", "Name"]);
      f.bank = label(text, ["Bank Name", "Bank"]) || grab(text, [/^([A-Z][A-Z &]+BANK)/im]);
      f.accountNumberMasked = label(text, ["Account Number", "A/C No", "A/C", "Account No"]);
      f.period = label(text, ["Statement Period", "Period"]);
      f.avgMonthlyBalance = label(text, ["Avg Monthly Balance", "Average Monthly Balance", "Average Balance"]);
      f.avgMonthlyCredits = label(text, ["Avg Monthly Credits", "Average Monthly Credits", "Monthly Credits"]);
      f.salaryCreditRemitter = label(text, ["Salary Credit Remitter", "Salary Remitter", "Credit Remitter", "Remitter"]);
      break;
    case "LOAN_FORM":
      f.applicantName = label(text, ["Applicant Name", "Applicant", "Name"]);
      f.pan = grab(text, [PAN_PATTERN, PAN_LOOSE]);
      f.declaredMonthlyIncome = label(text, ["Declared Monthly Income", "Monthly Income", "Declared Income"]);
      f.existingEMIs = label(text, ["Existing EMIs", "Existing EMI", "Current EMIs"]);
      f.loanAmount = label(text, ["Loan Amount Requested", "Loan Amount", "Amount Requested"]);
      f.loanTenureMonths = label(text, ["Loan Tenure Months", "Tenure", "Loan Tenure"]);
      f.loanPurpose = label(text, ["Loan Purpose", "Purpose"]);
      f.creditScore = label(text, ["Bureau Score", "CIBIL Score", "Credit Score", "CIBIL"]);
      break;
    default:
      return { fields: {}, coverage: 0 };
  }

  // Drop empties and measure how much of the schema we recovered.
  const schema = FIELD_SCHEMA[type as Exclude<DocumentType, "UNKNOWN">] ?? [];
  let found = 0;
  for (const key of schema) if (f[key]) found++;
  for (const k of Object.keys(f)) if (!f[k]) delete f[k];
  return { fields: f, coverage: schema.length ? found / schema.length : 0 };
}

function deriveAnomalies(type: DocumentType, fields: Record<string, string>, coverage: number): string[] {
  const out: string[] = [];
  if (fields.pan && !isValidPan(fields.pan))
    out.push("PAN does not match expected format AAAAA9999A");
  if (type !== "UNKNOWN" && coverage < 0.6)
    out.push("Several expected fields could not be read (low OCR coverage)");
  return out;
}

async function readText(file: File): Promise<string> {
  if (typeof file.text === "function") return file.text();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result ?? ""));
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}

function decodeEntities(s: string): string {
  const named: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    "#39": "'",
  };
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&([a-z0-9#]+);/gi, (m, name) => named[name.toLowerCase()] ?? m);
}

/**
 * Flattens a real-looking HTML document into the plain text an OCR engine would
 * emit. Plain-text inputs pass through untouched.
 */
function htmlToText(raw: string): string {
  if (!/<[a-z!/][\s\S]*>/i.test(raw)) return raw;
  let t = raw
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<head[\s\S]*?<\/head>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    // Block-level closes become line breaks; inline cells (td/th/span) become
    // spaces so a label and its value stay on the same line.
    .replace(/<\/(div|p|tr|li|h[1-6]|section|header|article|table|thead|tbody|ul|ol)>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  t = decodeEntities(t);
  return t
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n");
}

export async function fileToClassifiedDocument(file: File): Promise<ClassifiedDocument> {
  const rawText = htmlToText(await readText(file)).trim();
  const base: SourceDocument = {
    id: uid("doc"),
    fileName: file.name,
    trueType: "UNKNOWN",
    rawText,
    ocrConfidence: 0.9,
    fields: {},
  };
  const classified = classifyDocument(base);
  const type = classified.predictedType;
  const { fields, coverage } = parseFields(type, rawText);
  const ocrConfidence =
    type === "UNKNOWN"
      ? 0.58
      : clamp(0.72 + coverage * 0.26 + Math.random() * 0.02, 0.5, 0.99);
  return {
    ...classified,
    trueType: type,
    ocrConfidence,
    fields,
    anomalies: deriveAnomalies(type, fields, coverage),
  };
}

export interface IngestResult {
  documents: ClassifiedDocument[];
  label: string;
  skipped: string[];
}

/** Ingest a batch of dropped/selected files into one application batch. */
export async function ingestFiles(fileList: FileList | File[]): Promise<IngestResult> {
  const files = Array.from(fileList);
  const accepted: File[] = [];
  const skipped: string[] = [];
  for (const f of files) {
    const textLike =
      /\.(txt|text|md|csv|json|html?|xml)$/i.test(f.name) ||
      f.type.startsWith("text/") ||
      f.type === "application/json";
    if (textLike && f.size <= 1_000_000) accepted.push(f);
    else skipped.push(f.name);
  }

  const documents = await Promise.all(accepted.map(fileToClassifiedDocument));

  // Derive a display label from the applicant name on any document.
  const loan = documents.find((d) => d.predictedType === "LOAN_FORM");
  const idDoc = documents.find((d) => d.predictedType === "PAN" || d.predictedType === "AADHAAR");
  const name =
    loan?.fields.applicantName ||
    idDoc?.fields.name ||
    documents.find((d) => d.fields.name)?.fields.name ||
    "Uploaded Applicant";

  return { documents, label: name, skipped };
}

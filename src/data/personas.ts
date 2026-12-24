import type { DocumentType, SourceDocument } from "../types";

export interface Persona {
  id: string;
  name: string;
  tagline: string;
  /** Narrative shown on the picker so reviewers know what each case demonstrates. */
  scenario: string;
  accent: string;
  expected: "APPROVE" | "REVIEW" | "DECLINE";
  documents: Omit<SourceDocument, "id">[];
}

let docSeq = 0;
function doc(
  trueType: DocumentType,
  fileName: string,
  ocrConfidence: number,
  rawText: string,
  fields: Record<string, string>,
  anomalies: string[] = []
): Omit<SourceDocument, "id"> {
  docSeq++;
  return { fileName, trueType, ocrConfidence, rawText: rawText.trim(), fields, anomalies };
}

// ---------------------------------------------------------------------------
// Persona 1 — Priya Sharma: clean, consistent, strong profile. -> APPROVE
// ---------------------------------------------------------------------------
const priya: Persona = {
  id: "priya",
  name: "Priya Sharma",
  tagline: "Salaried · Senior Analyst · ₹12L loan",
  scenario:
    "Textbook clean file. All six documents present, every field reconciles, high credit score. Demonstrates a straight-through approval.",
  accent: "#22c55e",
  expected: "APPROVE",
  documents: [
    doc("PAN", "pan_card_priya.jpg", 0.985,
      `INCOME TAX DEPARTMENT  GOVT. OF INDIA\nPermanent Account Number Card\nPRIYA SHARMA\nFather: RAMESH SHARMA\nDOB 14/08/1992\nABCPS1234K`,
      { name: "PRIYA SHARMA", pan: "ABCPS1234K", dob: "14/08/1992", fatherName: "RAMESH SHARMA" }),
    doc("AADHAAR", "aadhaar_priya.pdf", 0.972,
      `GOVERNMENT OF INDIA\nPriya Sharma\nDOB: 14/08/1992  Gender: FEMALE\nXXXX XXXX 7731\nAddress: 14, Brigade Road, Bengaluru, Karnataka 560001`,
      { name: "PRIYA SHARMA", aadhaar: "XXXX XXXX 7731", dob: "14/08/1992", gender: "FEMALE", address: "14, Brigade Road, Bengaluru, Karnataka 560001" }),
    doc("SALARY_SLIP", "payslip_nov2026.pdf", 0.968,
      `NIMBUS TECHNOLOGIES PVT LTD\nPayslip for November 2026\nEmployee: Priya Sharma   Designation: Senior Analyst\nPAN: ABCPS1234K\nGross Pay 1,42,000   Deductions 23,000   Net Pay 1,19,000`,
      { name: "PRIYA SHARMA", employer: "NIMBUS TECHNOLOGIES PVT LTD", designation: "Senior Analyst", month: "Nov 2026", grossPay: "142000", deductions: "23000", netPay: "119000", pan: "ABCPS1234K" }),
    doc("EMPLOYMENT_LETTER", "employment_letter.pdf", 0.961,
      `NIMBUS TECHNOLOGIES PVT LTD\nTo Whom It May Concern\nThis certifies that Priya Sharma is employed as Senior Analyst since 05/03/2021.\nEmployment Type: Permanent / Salaried.  Annual CTC: 17,04,000`,
      { name: "PRIYA SHARMA", employer: "NIMBUS TECHNOLOGIES PVT LTD", designation: "Senior Analyst", dateOfJoining: "05/03/2021", employmentType: "SALARIED", annualCTC: "1704000", tenureMonths: "69" }),
    doc("BANK_STATEMENT", "hdfc_statement_6m.pdf", 0.958,
      `HDFC BANK  Savings Account Statement\nAccount Holder: Priya Sharma   A/C: XXXXXX4412\nPeriod: Jun 2026 - Nov 2026\nAvg Monthly Balance 2,48,000\nAvg Monthly Credits 1,21,000\nRecurring credit remitter: NIMBUS TECHNOLOGIES`,
      { accountHolder: "PRIYA SHARMA", bank: "HDFC BANK", accountNumberMasked: "XXXXXX4412", period: "Jun 2026 - Nov 2026", avgMonthlyBalance: "248000", avgMonthlyCredits: "121000", salaryCreditRemitter: "NIMBUS TECHNOLOGIES" }),
    doc("LOAN_FORM", "loan_application.pdf", 0.979,
      `PERSONAL LOAN APPLICATION\nApplicant: Priya Sharma   PAN: ABCPS1234K\nDeclared Monthly Income: 1,19,000\nExisting EMIs: 8,000\nLoan Amount Requested: 12,00,000  Tenure: 48 months\nPurpose: Home renovation\nBureau Score (CIBIL): 788`,
      { applicantName: "PRIYA SHARMA", pan: "ABCPS1234K", declaredMonthlyIncome: "119000", existingEMIs: "8000", loanAmount: "1200000", loanTenureMonths: "48", loanPurpose: "Home renovation", creditScore: "788" }),
  ],
};

// ---------------------------------------------------------------------------
// Persona 2 — Rohit Verma: income inflation + a name variant. -> REVIEW
// ---------------------------------------------------------------------------
const rohit: Persona = {
  id: "rohit",
  name: "Rohit Verma",
  tagline: "Salaried · Sales Lead · ₹9L loan",
  scenario:
    "Declared income far exceeds verified salary and bank credits, plus a name spelling variant across documents. Demonstrates cross-document inconsistency routing to human review.",
  accent: "#f59e0b",
  expected: "REVIEW",
  documents: [
    doc("PAN", "pan_rohit.jpg", 0.94,
      `INCOME TAX DEPARTMENT\nROHIT VERMA\nDOB 02/11/1988\nAKLPV9087M`,
      { name: "ROHIT VERMA", pan: "AKLPV9087M", dob: "02/11/1988", fatherName: "SURESH VERMA" }),
    doc("AADHAAR", "aadhaar_rohit.pdf", 0.93,
      `GOVERNMENT OF INDIA\nRohit Vermaa\nDOB: 02/11/1988  Gender: MALE\nXXXX XXXX 1190\nAddress: 88, Sector 21, Noida, Uttar Pradesh 201301`,
      { name: "ROHIT VERMAA", aadhaar: "XXXX XXXX 1190", dob: "02/11/1988", gender: "MALE", address: "88, Sector 21, Noida, Uttar Pradesh 201301" },
      ["Name spelling differs from PAN (VERMAA vs VERMA)"]),
    doc("SALARY_SLIP", "payslip_rohit.pdf", 0.92,
      `BRIGHTPATH RETAIL LTD\nPayslip October 2026\nEmployee: Rohit Verma   Designation: Sales Lead\nPAN: AKLPV9087M\nGross Pay 68,000   Deductions 11,000   Net Pay 57,000`,
      { name: "ROHIT VERMA", employer: "BRIGHTPATH RETAIL LTD", designation: "Sales Lead", month: "Oct 2026", grossPay: "68000", deductions: "11000", netPay: "57000", pan: "AKLPV9087M" }),
    doc("EMPLOYMENT_LETTER", "emp_letter_rohit.pdf", 0.9,
      `BRIGHTPATH RETAIL LTD\nRohit Verma, Sales Lead, joined 12/07/2025.\nEmployment Type: Salaried. Annual CTC: 8,16,000`,
      { name: "ROHIT VERMA", employer: "BRIGHTPATH RETAIL LTD", designation: "Sales Lead", dateOfJoining: "12/07/2025", employmentType: "SALARIED", annualCTC: "816000", tenureMonths: "17" }),
    doc("BANK_STATEMENT", "icici_statement.pdf", 0.89,
      `ICICI BANK Statement\nAccount Holder: Rohit Verma  A/C: XXXXXX8821\nPeriod: May 2026 - Oct 2026\nAvg Monthly Balance 41,000\nAvg Monthly Credits 59,000\nRecurring credit remitter: BRIGHTPATH RETAIL`,
      { accountHolder: "ROHIT VERMA", bank: "ICICI BANK", accountNumberMasked: "XXXXXX8821", period: "May 2026 - Oct 2026", avgMonthlyBalance: "41000", avgMonthlyCredits: "59000", salaryCreditRemitter: "BRIGHTPATH RETAIL" }),
    doc("LOAN_FORM", "loan_form_rohit.pdf", 0.95,
      `PERSONAL LOAN APPLICATION\nApplicant: Rohit Verma  PAN: AKLPV9087M\nDeclared Monthly Income: 1,35,000\nExisting EMIs: 14,000\nLoan Amount Requested: 9,00,000  Tenure: 60 months\nPurpose: Debt consolidation\nBureau Score (CIBIL): 712`,
      { applicantName: "ROHIT VERMA", pan: "AKLPV9087M", declaredMonthlyIncome: "135000", existingEMIs: "14000", loanAmount: "900000", loanTenureMonths: "60", loanPurpose: "Debt consolidation", creditScore: "712" },
      ["Declared income 135000 vs verified net pay 57000"]),
  ],
};

// ---------------------------------------------------------------------------
// Persona 3 — Anil Kumar: thin credit + heavy obligations. -> DECLINE
// ---------------------------------------------------------------------------
const anil: Persona = {
  id: "anil",
  name: "Anil Kumar",
  tagline: "Salaried · Technician · ₹8L loan",
  scenario:
    "Consistent documents, but a low bureau score and existing EMIs that push the obligation ratio past policy. Demonstrates a transparent rules-based decline.",
  accent: "#ef4444",
  expected: "DECLINE",
  documents: [
    doc("PAN", "pan_anil.jpg", 0.95,
      `INCOME TAX DEPARTMENT\nANIL KUMAR\nDOB 23/01/1979\nBXYPK4521L`,
      { name: "ANIL KUMAR", pan: "BXYPK4521L", dob: "23/01/1979", fatherName: "MOHAN KUMAR" }),
    doc("AADHAAR", "aadhaar_anil.pdf", 0.94,
      `GOVERNMENT OF INDIA\nAnil Kumar\nDOB: 23/01/1979  Gender: MALE\nXXXX XXXX 5540\nAddress: 23, Ashok Nagar, Chennai, Tamil Nadu 600083`,
      { name: "ANIL KUMAR", aadhaar: "XXXX XXXX 5540", dob: "23/01/1979", gender: "MALE", address: "23, Ashok Nagar, Chennai, Tamil Nadu 600083" }),
    doc("SALARY_SLIP", "payslip_anil.pdf", 0.93,
      `METRO ENGINEERING WORKS\nPayslip November 2026\nEmployee: Anil Kumar  Designation: Senior Technician\nPAN: BXYPK4521L\nGross Pay 52,000  Deductions 7,000  Net Pay 45,000`,
      { name: "ANIL KUMAR", employer: "METRO ENGINEERING WORKS", designation: "Senior Technician", month: "Nov 2026", grossPay: "52000", deductions: "7000", netPay: "45000", pan: "BXYPK4521L" }),
    doc("EMPLOYMENT_LETTER", "emp_letter_anil.pdf", 0.92,
      `METRO ENGINEERING WORKS\nAnil Kumar, Senior Technician, joined 01/06/2016.\nEmployment Type: Salaried. Annual CTC: 6,24,000`,
      { name: "ANIL KUMAR", employer: "METRO ENGINEERING WORKS", designation: "Senior Technician", dateOfJoining: "01/06/2016", employmentType: "SALARIED", annualCTC: "624000", tenureMonths: "126" }),
    doc("BANK_STATEMENT", "sbi_statement_anil.pdf", 0.9,
      `STATE BANK OF INDIA Statement\nAccount Holder: Anil Kumar  A/C: XXXXXX2201\nPeriod: Jun 2026 - Nov 2026\nAvg Monthly Balance 18,000\nAvg Monthly Credits 46,000\nRecurring credit remitter: METRO ENGINEERING`,
      { accountHolder: "ANIL KUMAR", bank: "STATE BANK OF INDIA", accountNumberMasked: "XXXXXX2201", period: "Jun 2026 - Nov 2026", avgMonthlyBalance: "18000", avgMonthlyCredits: "46000", salaryCreditRemitter: "METRO ENGINEERING" }),
    doc("LOAN_FORM", "loan_form_anil.pdf", 0.95,
      `PERSONAL LOAN APPLICATION\nApplicant: Anil Kumar  PAN: BXYPK4521L\nDeclared Monthly Income: 45,000\nExisting EMIs: 22,000\nLoan Amount Requested: 8,00,000  Tenure: 36 months\nPurpose: Medical expenses\nBureau Score (CIBIL): 611`,
      { applicantName: "ANIL KUMAR", pan: "BXYPK4521L", declaredMonthlyIncome: "45000", existingEMIs: "22000", loanAmount: "800000", loanTenureMonths: "36", loanPurpose: "Medical expenses", creditScore: "611" }),
  ],
};

// ---------------------------------------------------------------------------
// Persona 4 — Meena Iyer: tampering + mismatched salary remitter. -> REVIEW (high fraud)
// ---------------------------------------------------------------------------
const meena: Persona = {
  id: "meena",
  name: "Meena Iyer",
  tagline: "Salaried · Manager · ₹15L loan",
  scenario:
    "Document-tampering signals, an invalid PAN pattern, and salary credited from an entity unrelated to the stated employer. Demonstrates fraud detection and high-priority review routing.",
  accent: "#a855f7",
  expected: "REVIEW",
  documents: [
    doc("PAN", "pan_meena_scan.jpg", 0.71,
      `INCOME TAX DEPARTMENT\nMEENA IYER\nDOB 09/09/1990\nAK9PI12X4Q`,
      { name: "MEENA IYER", pan: "AK9PI12X4Q", dob: "09/09/1990", fatherName: "V IYER" },
      ["Low OCR confidence on PAN scan", "PAN does not match expected format AAAAA9999A"]),
    doc("AADHAAR", "aadhaar_meena.pdf", 0.9,
      `GOVERNMENT OF INDIA\nMeena Iyer\nDOB: 09/09/1990  Gender: FEMALE\nXXXX XXXX 3302\nAddress: 5, Residency Road, Pune, Maharashtra 411001`,
      { name: "MEENA IYER", aadhaar: "XXXX XXXX 3302", dob: "09/09/1990", gender: "FEMALE", address: "5, Residency Road, Pune, Maharashtra 411001" }),
    doc("SALARY_SLIP", "payslip_meena.pdf", 0.82,
      `ORION FINSERV PVT LTD\nPayslip September 2026\nEmployee: Meena Iyer  Designation: Manager\nPAN: AK9PI12X4Q\nGross Pay 1,60,000  Deductions 20,000  Net Pay 1,40,000`,
      { name: "MEENA IYER", employer: "ORION FINSERV PVT LTD", designation: "Manager", month: "Sep 2026", grossPay: "160000", deductions: "20000", netPay: "140000", pan: "AK9PI12X4Q" },
      ["Inconsistent font metrics detected in amount fields (possible edit)"]),
    doc("EMPLOYMENT_LETTER", "emp_letter_meena.pdf", 0.88,
      `ORION FINSERV PVT LTD\nMeena Iyer, Manager, joined 15/02/2023.\nEmployment Type: Salaried. Annual CTC: 19,20,000`,
      { name: "MEENA IYER", employer: "ORION FINSERV PVT LTD", designation: "Manager", dateOfJoining: "15/02/2023", employmentType: "SALARIED", annualCTC: "1920000", tenureMonths: "46" }),
    doc("BANK_STATEMENT", "axis_statement_meena.pdf", 0.86,
      `AXIS BANK Statement\nAccount Holder: Meena Iyer  A/C: XXXXXX6677\nPeriod: Apr 2026 - Sep 2026\nAvg Monthly Balance 61,000\nAvg Monthly Credits 1,38,000\nRecurring credit remitter: QUICKCASH SERVICES`,
      { accountHolder: "MEENA IYER", bank: "AXIS BANK", accountNumberMasked: "XXXXXX6677", period: "Apr 2026 - Sep 2026", avgMonthlyBalance: "61000", avgMonthlyCredits: "138000", salaryCreditRemitter: "QUICKCASH SERVICES" },
      ["Salary remitter (QUICKCASH SERVICES) does not match employer (ORION FINSERV)"]),
    doc("LOAN_FORM", "loan_form_meena.pdf", 0.93,
      `PERSONAL LOAN APPLICATION\nApplicant: Meena Iyer  PAN: AK9PI12X4Q\nDeclared Monthly Income: 1,40,000\nExisting EMIs: 10,000\nLoan Amount Requested: 15,00,000  Tenure: 60 months\nPurpose: Business expansion\nBureau Score (CIBIL): 744`,
      { applicantName: "MEENA IYER", pan: "AK9PI12X4Q", declaredMonthlyIncome: "140000", existingEMIs: "10000", loanAmount: "1500000", loanTenureMonths: "60", loanPurpose: "Business expansion", creditScore: "744" }),
  ],
};

// ---------------------------------------------------------------------------
// Persona 5 — Sandeep Rao: missing documents. -> REVIEW (completeness)
// ---------------------------------------------------------------------------
const sandeep: Persona = {
  id: "sandeep",
  name: "Sandeep Rao",
  tagline: "Salaried · Consultant · ₹6L loan",
  scenario:
    "A promising profile submitted without a salary slip or employment letter. Demonstrates missing-document detection and completeness-based routing.",
  accent: "#3b82f6",
  expected: "REVIEW",
  documents: [
    doc("PAN", "pan_sandeep.jpg", 0.96,
      `INCOME TAX DEPARTMENT\nSANDEEP RAO\nDOB 30/05/1986\nCQRPR7788H`,
      { name: "SANDEEP RAO", pan: "CQRPR7788H", dob: "30/05/1986", fatherName: "GOPAL RAO" }),
    doc("AADHAAR", "aadhaar_sandeep.pdf", 0.95,
      `GOVERNMENT OF INDIA\nSandeep Rao\nDOB: 30/05/1986  Gender: MALE\nXXXX XXXX 9911\nAddress: 42, Jubilee Hills, Hyderabad, Telangana 500033`,
      { name: "SANDEEP RAO", aadhaar: "XXXX XXXX 9911", dob: "30/05/1986", gender: "MALE", address: "42, Jubilee Hills, Hyderabad, Telangana 500033" }),
    doc("BANK_STATEMENT", "kotak_statement_sandeep.pdf", 0.92,
      `KOTAK MAHINDRA BANK Statement\nAccount Holder: Sandeep Rao  A/C: XXXXXX3455\nPeriod: Jun 2026 - Nov 2026\nAvg Monthly Balance 1,05,000\nAvg Monthly Credits 88,000\nRecurring credit remitter: VERTEX CONSULTING`,
      { accountHolder: "SANDEEP RAO", bank: "KOTAK MAHINDRA BANK", accountNumberMasked: "XXXXXX3455", period: "Jun 2026 - Nov 2026", avgMonthlyBalance: "105000", avgMonthlyCredits: "88000", salaryCreditRemitter: "VERTEX CONSULTING" }),
    doc("LOAN_FORM", "loan_form_sandeep.pdf", 0.94,
      `PERSONAL LOAN APPLICATION\nApplicant: Sandeep Rao  PAN: CQRPR7788H\nDeclared Monthly Income: 90,000\nExisting EMIs: 6,000\nLoan Amount Requested: 6,00,000  Tenure: 36 months\nPurpose: Education\nBureau Score (CIBIL): 759`,
      { applicantName: "SANDEEP RAO", pan: "CQRPR7788H", declaredMonthlyIncome: "90000", existingEMIs: "6000", loanAmount: "600000", loanTenureMonths: "36", loanPurpose: "Education", creditScore: "759" }),
  ],
};

export const PERSONAS: Persona[] = [priya, rohit, anil, meena, sandeep];

export function getPersona(id: string): Persona | undefined {
  return PERSONAS.find((p) => p.id === id);
}

// ---------------------------------------------------------------------------
// Domain types for the Lumen Loan Intelligence pipeline.
// All data is synthetic. Decisions produced here are ADVISORY only.
// ---------------------------------------------------------------------------

export type DocumentType =
  | "AADHAAR"
  | "PAN"
  | "BANK_STATEMENT"
  | "SALARY_SLIP"
  | "EMPLOYMENT_LETTER"
  | "LOAN_FORM"
  | "UNKNOWN";

export const DOCUMENT_LABELS: Record<DocumentType, string> = {
  AADHAAR: "Aadhaar (Identity)",
  PAN: "PAN Card (Identity)",
  BANK_STATEMENT: "Bank Statement",
  SALARY_SLIP: "Salary Slip",
  EMPLOYMENT_LETTER: "Employment Letter",
  LOAN_FORM: "Loan Application Form",
  UNKNOWN: "Unclassified Document",
};

/** A single uploaded/synthetic document before processing. */
export interface SourceDocument {
  id: string;
  fileName: string;
  /** Ground-truth type (synthetic). The classifier re-derives this. */
  trueType: DocumentType;
  /** Simulated raw OCR text extracted from the page. */
  rawText: string;
  /** Simulated per-document OCR confidence (0..1). */
  ocrConfidence: number;
  /** Structured fields the extractor pulls out of this document. */
  fields: Record<string, string>;
  /** Flags injected by synthetic personas to drive validation/fraud demos. */
  anomalies?: string[];
}

export interface ClassifiedDocument extends SourceDocument {
  predictedType: DocumentType;
  classifierConfidence: number;
  classifierScores: { type: DocumentType; score: number }[];
}

/** Consolidated applicant profile assembled from all documents. */
export interface ApplicantProfile {
  fullName: string;
  dob: string;
  age: number;
  pan: string;
  aadhaarMasked: string;
  address: string;
  employer: string;
  designation: string;
  employmentType: "SALARIED" | "SELF_EMPLOYED" | "CONTRACT";
  employmentTenureMonths: number;
  // Monetary (INR, monthly unless noted)
  netMonthlyIncomeSlip: number;
  avgBankCredits: number;
  avgBankBalance: number;
  declaredMonthlyIncome: number;
  existingMonthlyEMIs: number;
  creditScore: number;
  // Loan request
  loanAmount: number;
  loanTenureMonths: number;
  loanPurpose: string;
  annualInterestRate: number;
}

export type Severity = "pass" | "warn" | "fail";

export interface ValidationCheck {
  id: string;
  label: string;
  category: "IDENTITY" | "INCOME" | "EMPLOYMENT" | "COMPLETENESS";
  severity: Severity;
  detail: string;
  /** Values compared, for transparency in the UI. */
  evidence?: { source: string; value: string }[];
}

export interface FraudSignal {
  id: string;
  label: string;
  risk: "low" | "medium" | "high";
  score: number; // contribution to overall risk (0..100)
  detail: string;
}

export interface RuleResult {
  id: string;
  label: string;
  passed: boolean;
  requirement: string;
  actual: string;
  weight: number;
}

export interface FeatureContribution {
  feature: string;
  value: string;
  /** Signed contribution to the log-odds (SHAP-style), for explainability. */
  contribution: number;
}

export interface EligibilityResult {
  // Transparent business rules
  rules: RuleResult[];
  rulesPassed: number;
  rulesTotal: number;
  foir: number; // Fixed Obligation to Income Ratio (%)
  proposedEMI: number;
  // ML model (simulated, explainable)
  mlApprovalProbability: number; // 0..1
  featureContributions: FeatureContribution[];
  baseLogOdds: number;
  // Combined
  compositeScore: number; // 0..100
  recommendation: Decision;
  maxEligibleAmount: number;
}

export type Decision = "APPROVE" | "REVIEW" | "DECLINE";

export type PipelineStageId =
  | "ocr"
  | "classify"
  | "extract"
  | "validate"
  | "fraud"
  | "eligibility"
  | "summary"
  | "routing";

export interface StageStatus {
  id: PipelineStageId;
  label: string;
  status: "pending" | "running" | "done";
  startedAt?: number;
  durationMs?: number;
}

export interface ReviewRouting {
  requiresHumanReview: boolean;
  priority: "LOW" | "MEDIUM" | "HIGH";
  assignedQueue: string;
  reasons: string[];
}

export interface ApplicationSummary {
  headline: string;
  narrative: string[];
  strengths: string[];
  concerns: string[];
}

export type ApplicationStatus =
  | "DRAFT"
  | "PROCESSING"
  | "APPROVED"
  | "IN_REVIEW"
  | "DECLINED";

export interface Application {
  id: string;
  reference: string;
  createdAt: number;
  personaId: string;
  status: ApplicationStatus;
  documents: ClassifiedDocument[];
  profile: ApplicantProfile;
  validations: ValidationCheck[];
  fraudSignals: FraudSignal[];
  fraudScore: number; // 0..100
  eligibility: EligibilityResult;
  routing: ReviewRouting;
  summary: ApplicationSummary;
}

import type {
  ApplicantProfile,
  ApplicationSummary,
  EligibilityResult,
  FraudSignal,
  ReviewRouting,
  ValidationCheck,
} from "../types";
import { formatINR } from "./utils";

export function routeForReview(
  validations: ValidationCheck[],
  fraudScore: number,
  eligibility: EligibilityResult
): ReviewRouting {
  const reasons: string[] = [];

  const fails = validations.filter((v) => v.severity === "fail");
  const warns = validations.filter((v) => v.severity === "warn");
  for (const f of fails) reasons.push(`Validation failed: ${f.label}.`);
  if (fraudScore >= 40) reasons.push(`Elevated fraud risk score (${fraudScore}/100).`);
  else if (fraudScore >= 20) reasons.push(`Moderate fraud signals present (${fraudScore}/100).`);
  if (eligibility.recommendation === "REVIEW")
    reasons.push("Composite score falls in the discretionary band.");
  for (const w of warns.slice(0, 3)) reasons.push(`Soft flag: ${w.label}.`);

  const requiresHumanReview =
    eligibility.recommendation === "REVIEW" ||
    fails.length > 0 ||
    fraudScore >= 20 ||
    (eligibility.recommendation === "DECLINE" && fraudScore >= 15);

  let priority: ReviewRouting["priority"] = "LOW";
  if (fraudScore >= 40 || fails.length >= 2) priority = "HIGH";
  else if (fraudScore >= 20 || fails.length >= 1 || warns.length >= 2) priority = "MEDIUM";

  let assignedQueue = "Auto-Decision";
  if (requiresHumanReview) {
    if (fraudScore >= 40) assignedQueue = "Fraud & Risk Unit";
    else if (fails.some((f) => f.category === "INCOME")) assignedQueue = "Income Verification Desk";
    else if (fails.some((f) => f.category === "IDENTITY")) assignedQueue = "KYC / Identity Desk";
    else assignedQueue = "Credit Underwriting";
  }

  return {
    requiresHumanReview,
    priority,
    assignedQueue,
    reasons: reasons.length ? reasons : ["No exceptions — eligible for straight-through processing."],
  };
}

export function buildSummary(
  profile: ApplicantProfile,
  validations: ValidationCheck[],
  fraudSignals: FraudSignal[],
  eligibility: EligibilityResult,
  routing: ReviewRouting
): ApplicationSummary {
  const decisionWord =
    eligibility.recommendation === "APPROVE"
      ? "recommended for approval"
      : eligibility.recommendation === "DECLINE"
        ? "recommended for decline"
        : "routed for manual review";

  const headline = `${profile.fullName} · ${formatINR(profile.loanAmount, {
    compact: true,
  })} ${profile.loanPurpose.toLowerCase()} loan — ${decisionWord}.`;

  const narrative = [
    `${profile.fullName}, age ${profile.age}, a ${profile.designation.toLowerCase()} at ${profile.employer}, has requested ${formatINR(
      profile.loanAmount
    )} over ${profile.loanTenureMonths} months for ${profile.loanPurpose.toLowerCase()}.`,
    `Verified monthly income sits around ${formatINR(
      Math.min(profile.netMonthlyIncomeSlip || Infinity, profile.avgBankCredits || Infinity)
    )} against a bureau score of ${profile.creditScore}. The proposed EMI of ${formatINR(
      eligibility.proposedEMI
    )} produces a fixed-obligation ratio of ${eligibility.foir.toFixed(1)}%.`,
    `The model estimates a ${(eligibility.mlApprovalProbability * 100).toFixed(
      0
    )}% approval propensity; combined with policy rules (${eligibility.rulesPassed}/${eligibility.rulesTotal} passed) the composite score is ${eligibility.compositeScore.toFixed(
      0
    )}/100.`,
    routing.requiresHumanReview
      ? `This application is queued to ${routing.assignedQueue} at ${routing.priority} priority. All figures are advisory; a human underwriter makes the final credit decision.`
      : `No exceptions were raised. This application is eligible for straight-through processing, subject to final human sign-off per policy.`,
  ];

  const strengths: string[] = [];
  const concerns: string[] = [];

  for (const r of eligibility.rules) {
    if (r.passed && (r.id === "credit" || r.id === "foir" || r.id === "income"))
      strengths.push(`${r.label}: ${r.actual} (needs ${r.requirement}).`);
    if (!r.passed) concerns.push(`${r.label}: ${r.actual} vs required ${r.requirement}.`);
  }
  for (const v of validations) {
    if (v.severity === "pass" && v.category === "IDENTITY") strengths.push(v.label + ".");
    if (v.severity !== "pass") concerns.push(v.detail);
  }
  for (const s of fraudSignals) {
    if (s.risk === "high") concerns.push(`${s.label}: ${s.detail}`);
  }

  return {
    headline,
    narrative,
    strengths: dedupe(strengths).slice(0, 5),
    concerns: dedupe(concerns).slice(0, 6),
  };
}

function dedupe(arr: string[]): string[] {
  return Array.from(new Set(arr));
}

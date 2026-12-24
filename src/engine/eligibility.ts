import type {
  ApplicantProfile,
  Decision,
  EligibilityResult,
  FeatureContribution,
  RuleResult,
} from "../types";
import { calcEMI, clamp, formatINR, sigmoid } from "./utils";

// Policy thresholds — the transparent, auditable half of the decision.
const POLICY = {
  minAge: 21,
  maxAge: 60,
  minNetIncome: 25000,
  maxFOIR: 50, // %
  minCreditScore: 650,
  minTenureMonths: 6,
  maxLoanToAnnualIncome: 10, // multiple of annual verified income
};

function verifiedMonthlyIncome(p: ApplicantProfile): number {
  const refs = [p.netMonthlyIncomeSlip, p.avgBankCredits].filter((x) => x > 0);
  return refs.length ? Math.min(...refs) : p.declaredMonthlyIncome; // conservative
}

export function evaluateEligibility(p: ApplicantProfile, fraudScore: number): EligibilityResult {
  const income = verifiedMonthlyIncome(p);
  const proposedEMI = calcEMI(p.loanAmount, p.annualInterestRate, p.loanTenureMonths);
  const foir = income > 0 ? ((p.existingMonthlyEMIs + proposedEMI) / income) * 100 : 999;

  // --- Transparent business rules -----------------------------------------
  const rules: RuleResult[] = [
    {
      id: "age",
      label: "Age within policy band",
      passed: p.age >= POLICY.minAge && p.age <= POLICY.maxAge,
      requirement: `${POLICY.minAge}–${POLICY.maxAge} years`,
      actual: `${p.age} years`,
      weight: 1,
    },
    {
      id: "income",
      label: "Verified income above floor",
      passed: income >= POLICY.minNetIncome,
      requirement: `≥ ${formatINR(POLICY.minNetIncome)}/mo`,
      actual: `${formatINR(income)}/mo`,
      weight: 2,
    },
    {
      id: "foir",
      label: "Obligation ratio (FOIR) within limit",
      passed: foir <= POLICY.maxFOIR,
      requirement: `≤ ${POLICY.maxFOIR}%`,
      actual: `${foir.toFixed(1)}%`,
      weight: 3,
    },
    {
      id: "credit",
      label: "Bureau score above cutoff",
      passed: p.creditScore >= POLICY.minCreditScore,
      requirement: `≥ ${POLICY.minCreditScore}`,
      actual: `${p.creditScore}`,
      weight: 3,
    },
    {
      id: "tenure",
      label: "Employment tenure sufficient",
      passed: p.employmentTenureMonths >= POLICY.minTenureMonths,
      requirement: `≥ ${POLICY.minTenureMonths} months`,
      actual: `${p.employmentTenureMonths} months`,
      weight: 1,
    },
    {
      id: "lti",
      label: "Loan-to-income multiple acceptable",
      passed: income * 12 > 0 && p.loanAmount / (income * 12) <= POLICY.maxLoanToAnnualIncome,
      requirement: `≤ ${POLICY.maxLoanToAnnualIncome}× annual income`,
      actual: `${income > 0 ? (p.loanAmount / (income * 12)).toFixed(1) : "—"}×`,
      weight: 2,
    },
  ];

  const rulesPassed = rules.filter((r) => r.passed).length;
  const hardFail = rules.some((r) => !r.passed && (r.id === "credit" || r.id === "foir" || r.id === "age"));

  // --- Explainable ML scorer (logistic regression on normalised features) --
  // A stand-in for an XGBoost/LogReg model. Contributions are shown SHAP-style.
  const baseLogOdds = -0.4;
  const feats: { feature: string; value: string; z: number; w: number }[] = [
    {
      feature: "Bureau score",
      value: `${p.creditScore}`,
      z: (p.creditScore - 700) / 60,
      w: 1.6,
    },
    {
      feature: "FOIR",
      value: `${foir.toFixed(1)}%`,
      z: (40 - foir) / 15,
      w: 1.4,
    },
    {
      feature: "Verified income",
      value: `${formatINR(income, { compact: true })}/mo`,
      z: (income - 55000) / 40000,
      w: 1.1,
    },
    {
      feature: "Employment tenure",
      value: `${p.employmentTenureMonths} mo`,
      z: (p.employmentTenureMonths - 24) / 24,
      w: 0.7,
    },
    {
      feature: "Loan-to-income",
      value: income > 0 ? `${(p.loanAmount / (income * 12)).toFixed(1)}×` : "—",
      z: (6 - (income > 0 ? p.loanAmount / (income * 12) : 6)) / 3,
      w: 0.9,
    },
    {
      feature: "Fraud risk",
      value: `${fraudScore}/100`,
      z: (20 - fraudScore) / 25,
      w: 1.2,
    },
    {
      feature: "Savings buffer",
      value: `${formatINR(p.avgBankBalance, { compact: true })}`,
      z: (p.avgBankBalance - 60000) / 80000,
      w: 0.5,
    },
  ];

  const contributions: FeatureContribution[] = feats.map((f) => ({
    feature: f.feature,
    value: f.value,
    contribution: clamp(f.z, -3, 3) * f.w,
  }));

  const logOdds = baseLogOdds + contributions.reduce((a, c) => a + c.contribution, 0);
  const mlApprovalProbability = sigmoid(logOdds);

  // --- Composite score (rules + ML, penalised by fraud) -------------------
  const ruleScore = (rules.reduce((a, r) => a + (r.passed ? r.weight : 0), 0) /
    rules.reduce((a, r) => a + r.weight, 0)) * 100;
  const composite = clamp(
    0.45 * ruleScore + 0.55 * mlApprovalProbability * 100 - fraudScore * 0.4,
    0,
    100
  );

  // --- Recommendation ------------------------------------------------------
  let recommendation: Decision;
  if (hardFail || composite < 45) recommendation = "DECLINE";
  else if (composite >= 68 && fraudScore < 25 && rulesPassed === rules.length)
    recommendation = "APPROVE";
  else recommendation = "REVIEW";

  // Max eligible amount: largest principal keeping FOIR within policy.
  const headroom = Math.max(0, (POLICY.maxFOIR / 100) * income - p.existingMonthlyEMIs);
  const r = p.annualInterestRate / 12 / 100;
  const n = p.loanTenureMonths;
  const maxEligibleAmount =
    headroom > 0 ? (headroom * (Math.pow(1 + r, n) - 1)) / (r * Math.pow(1 + r, n)) : 0;

  return {
    rules,
    rulesPassed,
    rulesTotal: rules.length,
    foir,
    proposedEMI,
    mlApprovalProbability,
    featureContributions: contributions.sort(
      (a, b) => Math.abs(b.contribution) - Math.abs(a.contribution)
    ),
    baseLogOdds,
    compositeScore: composite,
    recommendation,
    maxEligibleAmount: Math.round(maxEligibleAmount / 1000) * 1000,
  };
}

export { POLICY };

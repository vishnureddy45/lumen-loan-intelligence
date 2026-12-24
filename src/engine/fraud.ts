import type {
  ApplicantProfile,
  ClassifiedDocument,
  FraudSignal,
  ValidationCheck,
} from "../types";
import { clamp, isValidPan } from "./utils";

/**
 * Derives fraud/suspicion signals from document anomalies, OCR quality, and
 * validation outcomes. Returns the signal list plus an aggregated 0-100 score.
 */
export function detectFraud(
  docs: ClassifiedDocument[],
  profile: ApplicantProfile,
  validations: ValidationCheck[]
): { signals: FraudSignal[]; score: number } {
  const signals: FraudSignal[] = [];

  // Document-level anomalies injected by the synthetic persona (stand-ins for
  // tampering / font-analysis detectors in a real system).
  for (const d of docs) {
    for (const a of d.anomalies ?? []) {
      const isTamper = /font|edit|tamper/i.test(a);
      const isLowOcr = /ocr|confidence|scan/i.test(a);
      signals.push({
        id: `${d.id}-${signals.length}`,
        label: isTamper ? "Possible document tampering" : isLowOcr ? "Low-quality scan" : "Document anomaly",
        risk: isTamper ? "high" : isLowOcr ? "medium" : "medium",
        score: isTamper ? 32 : isLowOcr ? 14 : 20,
        detail: `${d.fileName}: ${a}`,
      });
    }
  }

  // PAN format anomaly.
  if (profile.pan && !isValidPan(profile.pan)) {
    signals.push({
      id: "pan-format",
      label: "Malformed PAN",
      risk: "high",
      score: 25,
      detail: `PAN "${profile.pan}" violates the AAAAA9999A checksum pattern.`,
    });
  }

  // Salary remitter mismatch (from validations).
  const remitter = validations.find((v) => v.id === "remitter-consistency");
  if (remitter && remitter.severity === "fail") {
    signals.push({
      id: "remitter-mismatch",
      label: "Salary remitter mismatch",
      risk: "high",
      score: 28,
      detail: remitter.detail,
    });
  }

  // Income inflation.
  const verified = Math.max(profile.netMonthlyIncomeSlip, profile.avgBankCredits);
  if (verified > 0 && profile.declaredMonthlyIncome / verified > 1.4) {
    signals.push({
      id: "income-inflation",
      label: "Income overstatement",
      risk: "medium",
      score: 22,
      detail: `Declared income is ${(
        (profile.declaredMonthlyIncome / verified) * 100 -
        100
      ).toFixed(0)}% higher than verified income.`,
    });
  }

  // Name mismatch (from validations).
  const nameCheck = validations.find((v) => v.id === "name-consistency");
  if (nameCheck && nameCheck.severity !== "pass") {
    signals.push({
      id: "name-mismatch",
      label: "Identity name variance",
      risk: nameCheck.severity === "fail" ? "high" : "low",
      score: nameCheck.severity === "fail" ? 24 : 8,
      detail: nameCheck.detail,
    });
  }

  // Thin savings vs requested exposure (velocity-style heuristic).
  if (profile.avgBankBalance > 0 && profile.loanAmount / Math.max(profile.avgBankBalance, 1) > 25) {
    signals.push({
      id: "exposure-ratio",
      label: "High exposure vs liquidity",
      risk: "low",
      score: 6,
      detail: "Requested amount is large relative to maintained bank balance.",
    });
  }

  const score = clamp(
    signals.reduce((a, s) => a + s.score, 0),
    0,
    100
  );
  return { signals, score };
}

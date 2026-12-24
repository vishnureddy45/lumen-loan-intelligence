import type { ClassifiedDocument, DocumentType, SourceDocument } from "../types";

// Lightweight keyword-signature classifier. A production system would use a
// fine-tuned transformer (e.g. LayoutLM); the scoring shape is the same:
// per-class evidence -> softmax-like confidence.
const SIGNATURES: Record<Exclude<DocumentType, "UNKNOWN">, string[]> = {
  PAN: ["income tax department", "permanent account", "pan", "father"],
  AADHAAR: ["government of india", "aadhaar", "xxxx xxxx", "uidai", "gender"],
  SALARY_SLIP: ["payslip", "gross pay", "net pay", "deductions", "designation"],
  EMPLOYMENT_LETTER: ["to whom it may concern", "certifies", "joined", "annual ctc", "employment type"],
  BANK_STATEMENT: ["bank", "statement", "account holder", "avg monthly balance", "a/c", "credits"],
  LOAN_FORM: ["loan application", "loan amount", "tenure", "declared monthly income", "bureau score"],
};

function score(text: string, keywords: string[]): number {
  const hay = text.toLowerCase();
  let hits = 0;
  for (const kw of keywords) if (hay.includes(kw)) hits++;
  return hits / keywords.length;
}

export function classifyDocument(docInput: SourceDocument): ClassifiedDocument {
  const raw: { type: DocumentType; score: number }[] = (
    Object.keys(SIGNATURES) as Exclude<DocumentType, "UNKNOWN">[]
  ).map((type) => ({ type, score: score(docInput.rawText, SIGNATURES[type]) }));

  // Softmax for a confidence-like distribution.
  const temp = 6;
  const exps = raw.map((r) => Math.exp(r.score * temp));
  const sum = exps.reduce((a, b) => a + b, 0);
  const scores = raw
    .map((r, i) => ({ type: r.type, score: exps[i] / sum }))
    .sort((a, b) => b.score - a.score);

  const top = scores[0];
  const predictedType: DocumentType = top.score < 0.25 ? "UNKNOWN" : top.type;

  return {
    ...docInput,
    predictedType,
    classifierConfidence: top.score,
    classifierScores: scores,
  };
}

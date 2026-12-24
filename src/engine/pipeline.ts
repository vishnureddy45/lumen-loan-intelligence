import type { Persona } from "../data/personas";
import type {
  Application,
  ApplicationStatus,
  ClassifiedDocument,
  PipelineStageId,
  SourceDocument,
} from "../types";
import { classifyDocument } from "./classify";
import { detectFraud } from "./fraud";
import { evaluateEligibility } from "./eligibility";
import { extractProfile } from "./extract";
import { buildSummary, routeForReview } from "./summary";
import { uid } from "./utils";
import { runValidations } from "./validate";

export const STAGE_ORDER: { id: PipelineStageId; label: string }[] = [
  { id: "ocr", label: "OCR Extraction" },
  { id: "classify", label: "Document Classification" },
  { id: "extract", label: "Field Extraction" },
  { id: "validate", label: "Cross-Document Validation" },
  { id: "fraud", label: "Fraud & Anomaly Detection" },
  { id: "eligibility", label: "Eligibility Scoring" },
  { id: "summary", label: "Summary Generation" },
  { id: "routing", label: "Exception Routing" },
];

function statusFromDecision(app: Pick<Application, "eligibility" | "routing">): ApplicationStatus {
  if (app.routing.requiresHumanReview) return "IN_REVIEW";
  if (app.eligibility.recommendation === "APPROVE") return "APPROVED";
  if (app.eligibility.recommendation === "DECLINE") return "DECLINED";
  return "IN_REVIEW";
}

/**
 * Core assembly: takes already-classified documents and runs extraction,
 * validation, fraud, scoring, summary and routing. Shared by the persona path
 * and the drag-and-drop upload path.
 */
export function assembleApplication(
  documents: ClassifiedDocument[],
  personaId: string
): Application {
  const profile = extractProfile(documents);
  const validations = runValidations(documents, profile);
  const { signals, score } = detectFraud(documents, profile, validations);
  const eligibility = evaluateEligibility(profile, score);
  const routing = routeForReview(validations, score, eligibility);
  const summary = buildSummary(profile, validations, signals, eligibility, routing);

  const base = {
    id: uid("app"),
    reference: `LN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    createdAt: Date.now(),
    personaId,
    documents,
    profile,
    validations,
    fraudSignals: signals,
    fraudScore: score,
    eligibility,
    routing,
    summary,
  };
  return { ...base, status: statusFromDecision({ eligibility, routing }) };
}

/** Runs the full pipeline synchronously for a synthetic persona. */
export function processApplication(persona: Persona): Application {
  const sources: SourceDocument[] = persona.documents.map((d) => ({ ...d, id: uid("doc") }));
  const documents: ClassifiedDocument[] = sources.map(classifyDocument);
  return assembleApplication(documents, persona.id);
}

export interface StageTiming {
  id: PipelineStageId;
  durationMs: number;
}

/**
 * Drives the visual, staged timeline. Invokes onStage for each stage with a
 * simulated processing delay. The caller supplies the finished application.
 */
export async function animateStages(
  onStage: (stageId: PipelineStageId, index: number) => void,
  speed = 1
): Promise<void> {
  const perStage: Record<PipelineStageId, number> = {
    ocr: 900,
    classify: 650,
    extract: 700,
    validate: 600,
    fraud: 650,
    eligibility: 750,
    summary: 550,
    routing: 450,
  };
  for (let i = 0; i < STAGE_ORDER.length; i++) {
    const stage = STAGE_ORDER[i];
    onStage(stage.id, i);
    await new Promise((res) => setTimeout(res, perStage[stage.id] / speed));
  }
}

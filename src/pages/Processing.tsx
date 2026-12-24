import { motion } from "framer-motion";
import {
  Binary,
  CheckCircle2,
  FileSearch,
  Fingerprint,
  Gauge as GaugeIcon,
  Loader2,
  ScanLine,
  ShieldAlert,
  SplitSquareHorizontal,
  Wand2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getPersona } from "../data/personas";
import {
  animateStages,
  assembleApplication,
  processApplication,
  STAGE_ORDER,
} from "../engine/pipeline";
import type { PipelineStageId } from "../types";
import { useStore } from "../store/AppStore";
import { Avatar } from "../components/ui";

const STAGE_ICONS: Record<PipelineStageId, typeof FileSearch> = {
  ocr: ScanLine,
  classify: SplitSquareHorizontal,
  extract: FileSearch,
  validate: Fingerprint,
  fraud: ShieldAlert,
  eligibility: GaugeIcon,
  summary: Wand2,
  routing: Binary,
};

const STAGE_HINTS: Record<PipelineStageId, string> = {
  ocr: "Reading pixels into text with per-field confidence",
  classify: "Matching each page to a document type",
  extract: "Pulling structured fields into a unified profile",
  validate: "Reconciling identity, income and employment",
  fraud: "Scoring tampering and anomaly signals",
  eligibility: "Applying policy rules + ML propensity model",
  summary: "Drafting the underwriter-ready narrative",
  routing: "Deciding straight-through vs human review",
};

export default function Processing() {
  const { personaId } = useParams();
  const navigate = useNavigate();
  const { addApplication, pendingBatch } = useStore();
  const [active, setActive] = useState(-1);
  const started = useRef(false);

  const isUpload = personaId === "upload";
  const persona = !isUpload && personaId ? getPersona(personaId) : undefined;

  const display = isUpload
    ? pendingBatch
      ? { name: pendingBatch.label, tagline: `${pendingBatch.documents.length} uploaded documents`, accent: pendingBatch.accent }
      : null
    : persona
      ? { name: persona.name, tagline: persona.tagline, accent: persona.accent }
      : null;

  useEffect(() => {
    if (!display || started.current) return;
    if (isUpload && !pendingBatch) return;
    if (!isUpload && !persona) return;
    started.current = true;
    (async () => {
      await animateStages((_id, index) => setActive(index));
      setActive(STAGE_ORDER.length);
      const app =
        isUpload && pendingBatch
          ? assembleApplication(pendingBatch.documents, "upload")
          : processApplication(persona!);
      addApplication(app);
      setTimeout(() => navigate(`/application/${app.id}`), 700);
    })();
  }, [display, isUpload, persona, pendingBatch, addApplication, navigate]);

  if (!display) {
    return (
      <div className="content">
        <div className="empty">
          <h2>{isUpload ? "No uploaded batch found" : "Unknown applicant"}</h2>
          <p className="muted" style={{ marginBottom: 16 }}>
            {isUpload
              ? "The upload session expired. Please drop your documents again."
              : "This applicant profile could not be located."}
          </p>
          <button className="btn primary" onClick={() => navigate("/new")}>
            Back to new application
          </button>
        </div>
      </div>
    );
  }

  const pct = Math.min(100, Math.round((Math.max(0, active) / STAGE_ORDER.length) * 100));

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Processing Application</h1>
          <div className="sub">Running the 8-stage document intelligence pipeline</div>
        </div>
      </div>

      <div className="content" style={{ maxWidth: 900 }}>
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="row">
            <Avatar name={display.name} color={display.accent} />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{display.name}</div>
              <div className="faint">{display.tagline}</div>
            </div>
            <div className="col" style={{ alignItems: "flex-end" }}>
              <div style={{ fontSize: 26, fontWeight: 800 }}>{pct}%</div>
              <div className="faint" style={{ fontSize: 12 }}>
                {active >= STAGE_ORDER.length ? "Complete" : "Processing…"}
              </div>
            </div>
          </div>

          {/* Animated scan panel */}
          <div
            style={{
              position: "relative",
              height: 92,
              marginTop: 18,
              borderRadius: 12,
              overflow: "hidden",
              background:
                "repeating-linear-gradient(90deg,#eef3fa 0 14px,#ffffff 14px 28px)",
              border: "1px solid var(--border)",
            }}
          >
            {active < STAGE_ORDER.length && (
              <div
                className="scan-line"
                style={{ animation: "scanmove 1.1s ease-in-out infinite alternate" }}
              />
            )}
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "grid",
                placeItems: "center",
                color: "var(--text-faint)",
                fontFamily: "var(--mono)",
                fontSize: 12,
              }}
            >
              {active < STAGE_ORDER.length
                ? `> ${STAGE_ORDER[Math.max(0, active)]?.label ?? ""}…`
                : "> pipeline complete — redirecting"}
            </div>
          </div>
        </div>

        <div className="fade-grid">
          {STAGE_ORDER.map((stage, i) => {
            const Icon = STAGE_ICONS[stage.id];
            const done = i < active || active >= STAGE_ORDER.length;
            const running = i === active && active < STAGE_ORDER.length;
            return (
              <motion.div
                key={stage.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`stage-node ${running ? "running" : ""} ${done ? "done" : ""}`}
              >
                <div className="stage-dot">
                  {done ? (
                    <CheckCircle2 size={18} />
                  ) : running ? (
                    <Loader2 size={18} className="spin" />
                  ) : (
                    <Icon size={18} />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>
                    {i + 1}. {stage.label}
                  </div>
                  <div className="faint" style={{ fontSize: 12.5 }}>
                    {STAGE_HINTS[stage.id]}
                  </div>
                </div>
                {done && <span className="badge green">done</span>}
                {running && <span className="badge blue">running</span>}
              </motion.div>
            );
          })}
        </div>
      </div>
    </>
  );
}

import {
  ArrowRight,
  Download,
  FileCheck2,
  FileText,
  FolderDown,
  Info,
  Loader2,
  MousePointerClick,
  UploadCloud,
} from "lucide-react";
import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PERSONAS, type Persona } from "../data/personas";
import { ingestFiles } from "../engine/ingest";
import { useStore } from "../store/AppStore";
import { DOCUMENT_LABELS } from "../types";
import { Avatar, Card } from "../components/ui";

// Downloadable sample batches served from /public/samples.
const SAMPLE_BATCHES: {
  id: string;
  name: string;
  outcome: string;
  cls: string;
  accent: string;
  files: string[];
}[] = [
  {
    id: "priya",
    name: "Priya Sharma",
    outcome: "clean approval",
    cls: "green",
    accent: "#22c55e",
    files: [
      "priya_pan.html",
      "priya_aadhaar.html",
      "priya_salary_slip.html",
      "priya_employment_letter.html",
      "priya_bank_statement.html",
      "priya_loan_form.html",
    ],
  },
  {
    id: "vikram",
    name: "Vikram Nair",
    outcome: "fraud + income mismatch review",
    cls: "amber",
    accent: "#a855f7",
    files: [
      "vikram_pan.html",
      "vikram_aadhaar.html",
      "vikram_salary_slip.html",
      "vikram_employment_letter.html",
      "vikram_bank_statement.html",
      "vikram_loan_form.html",
    ],
  },
];

export default function NewApplication() {
  const navigate = useNavigate();
  const { setPendingBatch } = useStore();
  const [selected, setSelected] = useState<Persona | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const expectedBadge = (p: Persona) => {
    const cls = p.expected === "APPROVE" ? "green" : p.expected === "DECLINE" ? "red" : "amber";
    const label =
      p.expected === "APPROVE" ? "Likely approve" : p.expected === "DECLINE" ? "Likely decline" : "Likely review";
    return <span className={`badge ${cls}`}>{label}</span>;
  };

  async function runBatch(files: File[], accent: string) {
    setBusy(true);
    setError("");
    try {
      const res = await ingestFiles(files);
      if (!res.documents.length) {
        setError(
          "No readable documents were found. Drop the sample .html document files, or download a sample batch below."
        );
        setBusy(false);
        return;
      }
      setPendingBatch({ documents: res.documents, label: res.label, accent });
      navigate("/processing/upload");
    } catch {
      setError("Could not read the dropped files. Please try a bundled sample batch.");
      setBusy(false);
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (busy) return;
    const files = Array.from(e.dataTransfer.files);
    if (files.length) runBatch(files, "#1d4ed8");
  }

  async function loadSampleBatch(batch: (typeof SAMPLE_BATCHES)[number]) {
    setBusy(true);
    setError("");
    try {
      const files = await Promise.all(
        batch.files.map(async (name) => {
          const r = await fetch(`${import.meta.env.BASE_URL}samples/${name}`);
          const text = await r.text();
          return new File([text], name, { type: "text/plain" });
        })
      );
      await runBatch(files, batch.accent);
    } catch {
      setError("Could not load the bundled sample batch.");
      setBusy(false);
    }
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>New Loan Application</h1>
          <div className="sub">Upload documents or select a synthetic applicant</div>
        </div>
      </div>

      <div className="content">
        <div className="callout info" style={{ marginBottom: 20 }}>
          <Info size={20} style={{ color: "var(--accent)", flexShrink: 0 }} />
          <div>
            In production, applicants upload Aadhaar/PAN, bank statements, salary
            slips, an employment letter and the loan form. This demo ships
            <strong> realistic document facsimiles</strong> — open one to see an
            original-looking PAN card, payslip or bank statement. Drop them on the
            zone below and the engine flattens each to OCR text (the stand-in for
            PaddleOCR/Tesseract) and parses structured fields exactly as the live
            pipeline would. No real personal data is used.
          </div>
        </div>

        {/* ---------------------------------------------------- dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!dragging) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => !busy && inputRef.current?.click()}
          className="card"
          style={{
            marginBottom: 16,
            borderStyle: "dashed",
            borderColor: dragging ? "var(--brand)" : undefined,
            background: dragging ? "rgba(29,78,216,0.07)" : undefined,
            cursor: busy ? "progress" : "pointer",
            textAlign: "center",
            padding: "34px 20px",
            transition: "all 0.15s",
          }}
        >
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".html,.htm,.txt,.text,.md,.csv,.json,text/html,text/plain"
            style={{ display: "none" }}
            onChange={(e) => {
              if (e.target.files?.length) runBatch(Array.from(e.target.files), "#1d4ed8");
              e.target.value = "";
            }}
          />
          <div className="doc-icon" style={{ width: 56, height: 56, margin: "0 auto 14px" }}>
            {busy ? <Loader2 size={26} className="spin" style={{ color: "var(--brand)" }} /> : <UploadCloud size={26} className="muted" />}
          </div>
          <div style={{ fontWeight: 700, fontSize: 16 }}>
            {busy ? "Running OCR ingestion…" : dragging ? "Drop to ingest" : "Drag & drop document uploads"}
          </div>
          <div className="faint" style={{ fontSize: 13, marginTop: 4 }}>
            <MousePointerClick size={13} style={{ verticalAlign: "-2px" }} /> or click to browse ·
            accepts the sample document batches below
          </div>
          {error && (
            <div className="callout danger" style={{ marginTop: 16, fontSize: 12.5, textAlign: "left" }}>
              <Info size={16} style={{ flexShrink: 0 }} />
              <div>{error}</div>
            </div>
          )}
        </div>

        {/* ---------------------------------------------------- sample files */}
        <div className="section-title">
          <FolderDown size={15} /> Sample Document Batches (for drag &amp; drop)
        </div>
        <div className="grid cols-2" style={{ marginBottom: 22 }}>
          {SAMPLE_BATCHES.map((b) => (
            <Card key={b.id}>
              <div className="spread" style={{ marginBottom: 12 }}>
                <div className="row">
                  <Avatar name={b.name} color={b.accent} />
                  <div>
                    <div style={{ fontWeight: 700 }}>{b.name}</div>
                    <div className="faint" style={{ fontSize: 12 }}>
                      {b.files.length} documents
                    </div>
                  </div>
                </div>
                <span className={`badge ${b.cls}`}>{b.outcome}</span>
              </div>
              <div className="tag-row" style={{ marginBottom: 14 }}>
                {b.files.map((f) => (
                  <a
                    key={f}
                    className="chip"
                    href={`${import.meta.env.BASE_URL}samples/${f}`}
                    download={f}
                    onClick={(e) => e.stopPropagation()}
                    style={{ textDecoration: "none" }}
                  >
                    <Download size={12} /> {f.replace(/^[a-z]+_/, "")}
                  </a>
                ))}
              </div>
              <button
                className="btn sm primary"
                disabled={busy}
                onClick={() => loadSampleBatch(b)}
              >
                {busy ? <Loader2 size={14} className="spin" /> : <UploadCloud size={14} />}
                Simulate this upload batch
              </button>
            </Card>
          ))}
        </div>
        <div className="faint" style={{ fontSize: 12.5, marginBottom: 26 }}>
          Tip: download a batch (or open the project's <span className="mono">public/samples/</span>{" "}
          folder) and open any file to view the original-looking document, then
          drag the .html files onto the drop zone above to exercise the real
          ingestion path — OCR flattening, classification, field parsing,
          validation and scoring all run on the document contents.
        </div>

        {/* ---------------------------------------------------- personas */}
        <div className="section-title">
          <FileText size={15} /> Or pick a built-in synthetic profile
        </div>
        <div className="grid cols-3" style={{ marginBottom: 22 }}>
          {PERSONAS.map((p) => (
            <button
              key={p.id}
              className={`persona-card ${selected?.id === p.id ? "selected" : ""}`}
              onClick={() => setSelected(p)}
            >
              <div className="row" style={{ marginBottom: 12 }}>
                <Avatar name={p.name} color={p.accent} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{p.name}</div>
                  <div className="faint" style={{ fontSize: 12 }}>
                    {p.tagline}
                  </div>
                </div>
              </div>
              <div className="muted" style={{ fontSize: 12.5, minHeight: 72 }}>
                {p.scenario}
              </div>
              <div className="spread" style={{ marginTop: 12 }}>
                {expectedBadge(p)}
                <span className="chip">
                  <FileCheck2 size={13} /> {p.documents.length} docs
                </span>
              </div>
            </button>
          ))}
        </div>

        {selected && (
          <Card title={`Document batch · ${selected.name}`} icon={FileCheck2}>
            <div className="grid cols-2">
              {selected.documents.map((d, i) => (
                <div key={i} className="row" style={{ alignItems: "flex-start" }}>
                  <div className="doc-icon">
                    <FileText size={18} className="muted" />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{DOCUMENT_LABELS[d.trueType]}</div>
                    <div className="faint mono" style={{ fontSize: 12 }}>
                      {d.fileName}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="divider" />
            <div className="spread">
              <div className="faint" style={{ fontSize: 13 }}>
                The pipeline will OCR, classify, extract, validate, score and route
                this batch.
              </div>
              <button
                className="btn primary"
                onClick={() => navigate(`/processing/${selected.id}`)}
              >
                Run intelligence pipeline <ArrowRight size={16} />
              </button>
            </div>
          </Card>
        )}
      </div>
    </>
  );
}

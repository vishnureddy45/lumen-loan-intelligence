import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Brain,
  FileText,
  Fingerprint,
  Gauge as GaugeIcon,
  Layers,
  ListChecks,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getPersona } from "../data/personas";
import { POLICY } from "../engine/eligibility";
import { formatINR } from "../engine/utils";
import type { Application } from "../types";
import { DOCUMENT_LABELS } from "../types";
import { useStore } from "../store/AppStore";
import {
  Avatar,
  Card,
  DecisionBadge,
  Gauge,
  ProgressBar,
  SeverityIcon,
  StatusBadge,
} from "../components/ui";

type Tab = "overview" | "documents" | "validation" | "fraud" | "eligibility" | "summary";

const TABS: { id: Tab; label: string; icon: typeof FileText }[] = [
  { id: "overview", label: "Overview", icon: Layers },
  { id: "documents", label: "Documents & OCR", icon: ScanLine },
  { id: "validation", label: "Validation", icon: Fingerprint },
  { id: "fraud", label: "Fraud & Risk", icon: ShieldAlert },
  { id: "eligibility", label: "Eligibility", icon: GaugeIcon },
  { id: "summary", label: "Summary", icon: Sparkles },
];

export default function ApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getApplication, updateStatus } = useStore();
  const [tab, setTab] = useState<Tab>("overview");
  const app = id ? getApplication(id) : undefined;

  if (!app) {
    return (
      <div className="content">
        <div className="empty">
          <h2>Application not found</h2>
          <button className="btn primary" onClick={() => navigate("/")}>
            Back to dashboard
          </button>
        </div>
      </div>
    );
  }

  const persona = getPersona(app.personaId);
  const accent = persona?.accent ?? "#1d4ed8";

  return (
    <>
      <div className="topbar">
        <button className="btn ghost sm" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
        </button>
        <Avatar name={app.profile.fullName} color={accent} />
        <div>
          <h1 style={{ fontSize: 18 }}>{app.profile.fullName}</h1>
          <div className="sub mono">
            {app.reference} · {app.profile.loanPurpose}
          </div>
        </div>
        <div className="topbar-actions">
          <DecisionBadge decision={app.eligibility.recommendation} />
          <StatusBadge status={app.status} />
        </div>
      </div>

      <div className="content">
        <div className="tabs">
          {TABS.map((t) => (
            <div
              key={t.id}
              className={`tab ${tab === t.id ? "active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              <span className="row">
                <t.icon size={15} /> {t.label}
              </span>
            </div>
          ))}
        </div>

        {tab === "overview" && <Overview app={app} updateStatus={updateStatus} />}
        {tab === "documents" && <Documents app={app} />}
        {tab === "validation" && <Validation app={app} />}
        {tab === "fraud" && <Fraud app={app} />}
        {tab === "eligibility" && <Eligibility app={app} />}
        {tab === "summary" && <Summary app={app} />}
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Overview
function Overview({
  app,
  updateStatus,
}: {
  app: Application;
  updateStatus: (id: string, status: Application["status"], note?: string) => void;
}) {
  const p = app.profile;
  const e = app.eligibility;
  return (
    <div className="grid cols-3">
      <div style={{ gridColumn: "span 2" }} className="fade-grid">
        <div
          className={`callout ${
            e.recommendation === "APPROVE" ? "info" : e.recommendation === "DECLINE" ? "danger" : "warn"
          }`}
        >
          <BadgeCheck size={22} style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>
              Model recommendation: {e.recommendation}
            </div>
            <div className="muted" style={{ fontSize: 13 }}>
              {app.summary.headline}
            </div>
          </div>
        </div>

        <Card title="Applicant Profile" icon={UserCheck}>
          <div className="grid cols-2">
            <div>
              <div className="kv"><span className="k">Full name</span><span className="v">{p.fullName}</span></div>
              <div className="kv"><span className="k">Age</span><span className="v">{p.age}</span></div>
              <div className="kv"><span className="k">PAN</span><span className="v mono">{p.pan}</span></div>
              <div className="kv"><span className="k">Aadhaar</span><span className="v mono">{p.aadhaarMasked}</span></div>
              <div className="kv"><span className="k">Credit score</span><span className="v">{p.creditScore}</span></div>
            </div>
            <div>
              <div className="kv"><span className="k">Employer</span><span className="v">{p.employer}</span></div>
              <div className="kv"><span className="k">Designation</span><span className="v">{p.designation}</span></div>
              <div className="kv"><span className="k">Employment</span><span className="v">{p.employmentType}</span></div>
              <div className="kv"><span className="k">Tenure</span><span className="v">{p.employmentTenureMonths} mo</span></div>
              <div className="kv"><span className="k">Address</span><span className="v" style={{ fontSize: 12 }}>{p.address}</span></div>
            </div>
          </div>
        </Card>

        <Card title="Loan Request" icon={Banknote}>
          <div className="grid cols-2">
            <div>
              <div className="kv"><span className="k">Amount requested</span><span className="v">{formatINR(p.loanAmount)}</span></div>
              <div className="kv"><span className="k">Tenure</span><span className="v">{p.loanTenureMonths} months</span></div>
              <div className="kv"><span className="k">Interest rate</span><span className="v">{p.annualInterestRate}% p.a.</span></div>
            </div>
            <div>
              <div className="kv"><span className="k">Proposed EMI</span><span className="v">{formatINR(e.proposedEMI)}</span></div>
              <div className="kv"><span className="k">Existing EMIs</span><span className="v">{formatINR(p.existingMonthlyEMIs)}</span></div>
              <div className="kv"><span className="k">Max eligible</span><span className="v">{formatINR(e.maxEligibleAmount)}</span></div>
            </div>
          </div>
        </Card>

        <Card title="Human Review Routing" icon={ShieldCheck}>
          <div className="spread" style={{ marginBottom: 12 }}>
            <div className="row">
              <span className={`badge ${app.routing.requiresHumanReview ? "amber" : "green"}`}>
                {app.routing.requiresHumanReview ? "Human review required" : "Straight-through eligible"}
              </span>
              {app.routing.requiresHumanReview && (
                <span
                  className={`badge ${
                    app.routing.priority === "HIGH" ? "red" : app.routing.priority === "MEDIUM" ? "amber" : "gray"
                  }`}
                >
                  {app.routing.priority} priority
                </span>
              )}
            </div>
            <span className="chip">Queue: {app.routing.assignedQueue}</span>
          </div>
          <ul className="list-reset" style={{ display: "grid", gap: 7 }}>
            {app.routing.reasons.map((r, i) => (
              <li key={i} className="muted" style={{ fontSize: 13 }}>
                • {r}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {/* Right rail */}
      <div className="fade-grid">
        <Card title="Composite Score" icon={GaugeIcon}>
          <div style={{ display: "grid", placeItems: "center", padding: "6px 0 14px" }}>
            <Gauge value={e.compositeScore} label="/ 100" />
          </div>
          <div className="kv"><span className="k">Policy rules</span><span className="v">{e.rulesPassed}/{e.rulesTotal} passed</span></div>
          <div className="kv"><span className="k">ML approval propensity</span><span className="v">{Math.round(e.mlApprovalProbability * 100)}%</span></div>
          <div className="kv"><span className="k">FOIR</span><span className="v">{e.foir.toFixed(1)}%</span></div>
          <div className="kv"><span className="k">Fraud score</span><span className="v">{app.fraudScore}/100</span></div>
        </Card>

        <Card title="Underwriter Actions" icon={ListChecks}>
          <div className="callout warn" style={{ marginBottom: 14, fontSize: 12.5 }}>
            Advisory only. The final credit decision rests with an authorised
            human underwriter per approved policy.
          </div>
          <div className="col" style={{ gap: 10 }}>
            <button
              className="btn success"
              onClick={() => updateStatus(app.id, "APPROVED", "Overridden to Approved by underwriter")}
            >
              <BadgeCheck size={16} /> Approve
            </button>
            <button
              className="btn"
              onClick={() => updateStatus(app.id, "IN_REVIEW", "Sent to review queue by underwriter")}
            >
              <ShieldCheck size={16} /> Send to review
            </button>
            <button
              className="btn danger"
              onClick={() => updateStatus(app.id, "DECLINED", "Overridden to Declined by underwriter")}
            >
              Decline
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Documents
function Documents({ app }: { app: Application }) {
  return (
    <div className="fade-grid">
      {app.documents.map((d) => {
        const correct = d.predictedType === d.trueType;
        return (
          <Card key={d.id}>
            <div className="spread" style={{ marginBottom: 14 }}>
              <div className="row">
                <div className="doc-icon">
                  <FileText size={18} className="muted" />
                </div>
                <div>
                  <div style={{ fontWeight: 700 }}>{DOCUMENT_LABELS[d.predictedType]}</div>
                  <div className="faint mono" style={{ fontSize: 12 }}>
                    {d.fileName}
                  </div>
                </div>
              </div>
              <div className="row">
                <span className={`badge ${correct ? "green" : "amber"}`}>
                  {correct ? "classified" : "re-check type"}
                </span>
                <span className="chip">OCR {Math.round(d.ocrConfidence * 100)}%</span>
              </div>
            </div>

            <div className="grid cols-2">
              <div>
                <div className="section-title">Raw OCR output</div>
                <div className="ocr-text">{d.rawText}</div>
                <div className="section-title" style={{ marginTop: 16 }}>
                  Classifier confidence
                </div>
                {d.classifierScores.slice(0, 3).map((s) => (
                  <div key={s.type} style={{ marginBottom: 8 }}>
                    <div className="spread" style={{ fontSize: 12.5, marginBottom: 3 }}>
                      <span className="muted">{DOCUMENT_LABELS[s.type]}</span>
                      <span className="mono">{Math.round(s.score * 100)}%</span>
                    </div>
                    <ProgressBar value={s.score * 100} />
                  </div>
                ))}
              </div>
              <div>
                <div className="section-title">Extracted fields</div>
                {Object.entries(d.fields).map(([k, v]) => (
                  <div key={k} className="kv">
                    <span className="k">{k}</span>
                    <span className="v mono" style={{ fontSize: 12.5 }}>
                      {v}
                    </span>
                  </div>
                ))}
                {d.anomalies && d.anomalies.length > 0 && (
                  <div className="callout danger" style={{ marginTop: 12, fontSize: 12.5 }}>
                    <ShieldAlert size={16} style={{ flexShrink: 0 }} />
                    <div>
                      {d.anomalies.map((a, i) => (
                        <div key={i}>{a}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- Validation
function Validation({ app }: { app: Application }) {
  const groups = ["IDENTITY", "INCOME", "EMPLOYMENT", "COMPLETENESS"] as const;
  const pass = app.validations.filter((v) => v.severity === "pass").length;
  const warn = app.validations.filter((v) => v.severity === "warn").length;
  const fail = app.validations.filter((v) => v.severity === "fail").length;
  return (
    <>
      <div className="grid cols-3" style={{ marginBottom: 18 }}>
        <div className="stat"><div className="label">Checks passed</div><div className="value sev-pass">{pass}</div></div>
        <div className="stat"><div className="label">Soft warnings</div><div className="value sev-warn">{warn}</div></div>
        <div className="stat"><div className="label">Failures</div><div className="value sev-fail">{fail}</div></div>
      </div>
      {groups.map((g) => {
        const items = app.validations.filter((v) => v.category === g);
        if (!items.length) return null;
        return (
          <div key={g} style={{ marginBottom: 18 }}>
            <div className="section-title">{g}</div>
            {items.map((v) => (
              <div key={v.id} className="severity-row">
                <span className="ico">
                  <SeverityIcon severity={v.severity} />
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600 }}>{v.label}</div>
                  <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
                    {v.detail}
                  </div>
                  {v.evidence && (
                    <div className="tag-row" style={{ marginTop: 10 }}>
                      {v.evidence.map((ev, i) => (
                        <span key={i} className="chip">
                          <span className="faint">{ev.source}:</span>&nbsp;
                          <span className="mono">{ev.value}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}

// ---------------------------------------------------------------- Fraud
function Fraud({ app }: { app: Application }) {
  const riskColor = app.fraudScore >= 40 ? "var(--red)" : app.fraudScore >= 20 ? "var(--amber)" : "var(--green)";
  const riskLabel = app.fraudScore >= 40 ? "High risk" : app.fraudScore >= 20 ? "Moderate risk" : "Low risk";
  return (
    <div className="grid cols-3">
      <Card title="Fraud Risk" icon={ShieldAlert}>
        <div style={{ display: "grid", placeItems: "center", padding: "6px 0 10px" }}>
          <Gauge value={app.fraudScore} label="risk" color={riskColor} />
        </div>
        <div className="spread">
          <span className="muted">Classification</span>
          <span className="badge" style={{ color: riskColor, borderColor: riskColor }}>
            {riskLabel}
          </span>
        </div>
      </Card>
      <div style={{ gridColumn: "span 2" }}>
        <Card title={`Detected Signals (${app.fraudSignals.length})`} icon={ShieldAlert}>
          {app.fraudSignals.length === 0 ? (
            <div className="callout info">
              <ShieldCheck size={18} />
              <div>No fraud or tampering signals were detected in this batch.</div>
            </div>
          ) : (
            app.fraudSignals.map((s) => (
              <div key={s.id} className="severity-row">
                <span className="ico">
                  <ShieldAlert
                    size={18}
                    className={s.risk === "high" ? "sev-fail" : s.risk === "medium" ? "sev-warn" : "muted"}
                  />
                </span>
                <div style={{ flex: 1 }}>
                  <div className="spread">
                    <div style={{ fontWeight: 600 }}>{s.label}</div>
                    <span
                      className={`badge ${s.risk === "high" ? "red" : s.risk === "medium" ? "amber" : "gray"}`}
                    >
                      {s.risk} · +{s.score}
                    </span>
                  </div>
                  <div className="muted" style={{ fontSize: 13, marginTop: 2 }}>
                    {s.detail}
                  </div>
                </div>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Eligibility
function Eligibility({ app }: { app: Application }) {
  const e = app.eligibility;
  const foirColor = e.foir <= POLICY.maxFOIR ? "var(--green)" : "var(--red)";
  const contribData = e.featureContributions.map((c) => ({
    name: c.feature,
    value: Number(c.contribution.toFixed(2)),
    raw: c.value,
  }));
  return (
    <div className="fade-grid">
      <div className="grid cols-3">
        <Card title="ML Approval Propensity" icon={Brain}>
          <div style={{ display: "grid", placeItems: "center", padding: "6px 0 10px" }}>
            <Gauge value={e.mlApprovalProbability * 100} label="propensity" color="var(--accent)" />
          </div>
          <div className="faint" style={{ fontSize: 12, textAlign: "center" }}>
            Logistic model · base log-odds {e.baseLogOdds.toFixed(2)}
          </div>
        </Card>
        <Card title="Obligation Ratio (FOIR)" icon={GaugeIcon}>
          <div style={{ padding: "20px 0" }}>
            <div className="spread" style={{ marginBottom: 8 }}>
              <span style={{ fontSize: 30, fontWeight: 800, color: foirColor }}>
                {e.foir.toFixed(1)}%
              </span>
              <span className="muted">limit {POLICY.maxFOIR}%</span>
            </div>
            <ProgressBar value={e.foir} tone={foirColor} />
            <div className="faint" style={{ fontSize: 12, marginTop: 10 }}>
              (Existing EMIs {formatINR(app.profile.existingMonthlyEMIs)} + proposed{" "}
              {formatINR(e.proposedEMI)}) ÷ verified income
            </div>
          </div>
        </Card>
        <Card title="Max Eligible" icon={Banknote}>
          <div style={{ padding: "20px 0", textAlign: "center" }}>
            <div style={{ fontSize: 26, fontWeight: 800 }}>
              {formatINR(e.maxEligibleAmount, { compact: true })}
            </div>
            <div className="faint" style={{ fontSize: 12, marginTop: 6 }}>
              Largest principal keeping FOIR ≤ {POLICY.maxFOIR}% at {app.profile.annualInterestRate}% over{" "}
              {app.profile.loanTenureMonths} months
            </div>
            <div className="divider" />
            <div className="muted" style={{ fontSize: 13 }}>
              Requested {formatINR(app.profile.loanAmount, { compact: true })}
            </div>
          </div>
        </Card>
      </div>

      <Card title="Transparent Business Rules" icon={ListChecks} sub={`${e.rulesPassed}/${e.rulesTotal} passed`}>
        <table className="table">
          <thead>
            <tr>
              <th>Rule</th>
              <th>Requirement</th>
              <th>Applicant</th>
              <th>Weight</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {e.rules.map((r) => (
              <tr key={r.id} style={{ cursor: "default" }}>
                <td style={{ fontWeight: 600 }}>{r.label}</td>
                <td className="mono muted">{r.requirement}</td>
                <td className="mono">{r.actual}</td>
                <td className="faint">×{r.weight}</td>
                <td>
                  <span className={`badge ${r.passed ? "green" : "red"}`}>
                    {r.passed ? "pass" : "fail"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card
        title="Model Explainability (feature contributions)"
        icon={Brain}
        sub="SHAP-style log-odds impact"
      >
        <div style={{ height: 280 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={contribData} layout="vertical" margin={{ left: 30, right: 20 }}>
              <XAxis type="number" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="name"
                width={120}
                tick={{ fill: "#4a5a74", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(29,78,216,0.06)" }}
                contentStyle={{ background: "#ffffff", border: "1px solid #dde5f0", borderRadius: 10, color: "#0f1f3d", boxShadow: "0 10px 30px -14px rgba(23,42,77,.25)" }}
                formatter={(v: number, _n, item) => [`${v} log-odds · ${item.payload.raw}`, "Impact"]}
              />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {contribData.map((c, i) => (
                  <Cell key={i} fill={c.value >= 0 ? "#059669" : "#dc2626"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="faint" style={{ fontSize: 12.5, marginTop: 8 }}>
          Green bars push toward approval, red toward decline. Contributions sum
          onto the base log-odds, then pass through a sigmoid to yield the{" "}
          {Math.round(e.mlApprovalProbability * 100)}% propensity above.
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Summary
function Summary({ app }: { app: Application }) {
  const s = app.summary;
  return (
    <div className="grid cols-3">
      <div style={{ gridColumn: "span 2" }}>
        <Card title="Application Summary" icon={Sparkles}>
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              lineHeight: 1.45,
              marginBottom: 16,
              color: "var(--text)",
            }}
          >
            {s.headline}
          </div>
          {s.narrative.map((para, i) => (
            <p key={i} className="muted" style={{ fontSize: 13.5, lineHeight: 1.7, marginTop: 0 }}>
              {para}
            </p>
          ))}
          <div className="callout warn" style={{ marginTop: 16, fontSize: 12.5 }}>
            Generated narrative for underwriter assistance. All figures are
            advisory and derived from synthetic documents.
          </div>
        </Card>
      </div>
      <div className="fade-grid">
        <Card title="Strengths" icon={BadgeCheck}>
          {s.strengths.length ? (
            <ul className="list-reset" style={{ display: "grid", gap: 10 }}>
              {s.strengths.map((x, i) => (
                <li key={i} className="row" style={{ alignItems: "flex-start", fontSize: 13 }}>
                  <SeverityIcon severity="pass" size={16} /> <span className="muted">{x}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="faint">None identified.</div>
          )}
        </Card>
        <Card title="Concerns" icon={ShieldAlert}>
          {s.concerns.length ? (
            <ul className="list-reset" style={{ display: "grid", gap: 10 }}>
              {s.concerns.map((x, i) => (
                <li key={i} className="row" style={{ alignItems: "flex-start", fontSize: 13 }}>
                  <SeverityIcon severity="warn" size={16} /> <span className="muted">{x}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="faint">No material concerns.</div>
          )}
        </Card>
      </div>
    </div>
  );
}

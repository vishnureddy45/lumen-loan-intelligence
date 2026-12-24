import {
  ArrowUpRight,
  BadgeCheck,
  Inbox,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getPersona } from "../data/personas";
import { formatINR } from "../engine/utils";
import { useStore } from "../store/AppStore";
import { Avatar, Card, DecisionBadge } from "../components/ui";

const PRIORITY_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 } as const;

export default function ReviewQueue() {
  const { applications, updateStatus } = useStore();
  const navigate = useNavigate();

  const queue = applications
    .filter((a) => a.status === "IN_REVIEW")
    .sort((a, b) => PRIORITY_RANK[a.routing.priority] - PRIORITY_RANK[b.routing.priority]);

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Human Review Queue</h1>
          <div className="sub">Exceptions routed for underwriter decision</div>
        </div>
        <div className="topbar-actions">
          <span className="chip">
            <Inbox size={14} /> {queue.length} pending
          </span>
        </div>
      </div>

      <div className="content">
        {queue.length === 0 ? (
          <Card>
            <div className="empty">
              <ShieldCheck size={48} />
              <h2 style={{ marginBottom: 6 }}>Queue is clear</h2>
              <p className="muted">
                No applications are currently awaiting human review. Exceptions
                raised by the pipeline will appear here, prioritised by risk.
              </p>
            </div>
          </Card>
        ) : (
          <div className="fade-grid">
            {queue.map((a) => {
              const persona = getPersona(a.personaId);
              const highRisk = a.fraudScore >= 40;
              return (
                <Card key={a.id}>
                  <div className="spread" style={{ gap: 16, flexWrap: "wrap" }}>
                    <div className="row" style={{ flex: 1, minWidth: 260 }}>
                      <Avatar name={a.profile.fullName} color={persona?.accent ?? "#1d4ed8"} />
                      <div>
                        <div className="row" style={{ gap: 8 }}>
                          <span style={{ fontWeight: 700 }}>{a.profile.fullName}</span>
                          <span
                            className={`badge ${
                              a.routing.priority === "HIGH"
                                ? "red"
                                : a.routing.priority === "MEDIUM"
                                  ? "amber"
                                  : "gray"
                            }`}
                          >
                            {a.routing.priority}
                          </span>
                        </div>
                        <div className="faint mono" style={{ fontSize: 12 }}>
                          {a.reference} · {formatINR(a.profile.loanAmount, { compact: true })} ·{" "}
                          {a.routing.assignedQueue}
                        </div>
                      </div>
                    </div>

                    <div className="row" style={{ gap: 16 }}>
                      <div className="col" style={{ alignItems: "center" }}>
                        <span className="faint" style={{ fontSize: 11 }}>
                          COMPOSITE
                        </span>
                        <span style={{ fontWeight: 800, fontSize: 18 }}>
                          {Math.round(a.eligibility.compositeScore)}
                        </span>
                      </div>
                      <div className="col" style={{ alignItems: "center" }}>
                        <span className="faint" style={{ fontSize: 11 }}>
                          FRAUD
                        </span>
                        <span
                          style={{
                            fontWeight: 800,
                            fontSize: 18,
                            color: highRisk ? "var(--red)" : a.fraudScore >= 20 ? "var(--amber)" : "var(--green)",
                          }}
                        >
                          {a.fraudScore}
                        </span>
                      </div>
                      <DecisionBadge decision={a.eligibility.recommendation} />
                    </div>
                  </div>

                  <div className="divider" />

                  <div className="spread" style={{ gap: 16, flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: 260 }}>
                      <div className="section-title" style={{ marginBottom: 6 }}>
                        <ShieldAlert size={14} /> Why it's here
                      </div>
                      <ul className="list-reset" style={{ display: "grid", gap: 4 }}>
                        {a.routing.reasons.slice(0, 3).map((r, i) => (
                          <li key={i} className="muted" style={{ fontSize: 12.5 }}>
                            • {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="row">
                      <button
                        className="btn sm success"
                        onClick={() => updateStatus(a.id, "APPROVED", "Approved from review queue")}
                      >
                        <BadgeCheck size={15} /> Approve
                      </button>
                      <button
                        className="btn sm danger"
                        onClick={() => updateStatus(a.id, "DECLINED", "Declined from review queue")}
                      >
                        Decline
                      </button>
                      <button className="btn sm" onClick={() => navigate(`/application/${a.id}`)}>
                        Open <ArrowUpRight size={14} />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}

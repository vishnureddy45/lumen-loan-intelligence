import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  FileStack,
  Plus,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Bar,
  BarChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { getPersona, PERSONAS } from "../data/personas";
import { processApplication } from "../engine/pipeline";
import { useStore } from "../store/AppStore";
import { formatINR } from "../engine/utils";
import { Avatar, Card, DecisionBadge, Stat, StatusBadge } from "../components/ui";

export default function Dashboard() {
  const { applications, addApplication } = useStore();
  const navigate = useNavigate();

  const total = applications.length;
  const approved = applications.filter((a) => a.status === "APPROVED").length;
  const inReview = applications.filter((a) => a.status === "IN_REVIEW").length;
  const declined = applications.filter((a) => a.status === "DECLINED").length;
  const approvalRate = total ? Math.round((approved / total) * 100) : 0;
  const avgFraud = total
    ? Math.round(applications.reduce((a, x) => a + x.fraudScore, 0) / total)
    : 0;
  const portfolioValue = applications
    .filter((a) => a.status === "APPROVED")
    .reduce((a, x) => a + x.profile.loanAmount, 0);

  const pieData = [
    { name: "Approved", value: approved, color: "#059669" },
    { name: "In Review", value: inReview, color: "#d97706" },
    { name: "Declined", value: declined, color: "#dc2626" },
  ].filter((d) => d.value > 0);

  const barData = applications
    .slice(0, 8)
    .reverse()
    .map((a) => ({
      name: a.profile.fullName.split(" ")[0],
      score: Math.round(a.eligibility.compositeScore),
      fraud: a.fraudScore,
    }));

  function seedDemo() {
    PERSONAS.forEach((p) => addApplication(processApplication(p)));
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Portfolio Dashboard</h1>
          <div className="sub">Document intelligence &amp; loan decisioning overview</div>
        </div>
        <div className="topbar-actions">
          {total === 0 && (
            <button className="btn ghost" onClick={seedDemo}>
              <Activity size={16} /> Load demo data
            </button>
          )}
          <button className="btn primary" onClick={() => navigate("/new")}>
            <Plus size={16} /> New Application
          </button>
        </div>
      </div>

      <div className="content">
        {total === 0 ? (
          <Card>
            <div className="empty">
              <FileStack size={54} />
              <h2 style={{ marginBottom: 8 }}>No applications yet</h2>
              <p className="muted" style={{ maxWidth: 440, margin: "0 auto 20px" }}>
                Process a synthetic loan application through the full 8-stage
                intelligence pipeline, or load the demo portfolio to explore
                approvals, reviews and declines.
              </p>
              <div className="row" style={{ justifyContent: "center" }}>
                <button className="btn primary" onClick={() => navigate("/new")}>
                  <Plus size={16} /> Process an application
                </button>
                <button className="btn" onClick={seedDemo}>
                  <Activity size={16} /> Load demo data
                </button>
              </div>
            </div>
          </Card>
        ) : (
          <>
            <div className="grid cols-4" style={{ marginBottom: 18 }}>
              <Stat
                label="Total Applications"
                value={total}
                hint="Processed end-to-end"
                icon={FileStack}
                tone="#1d4ed8"
              />
              <Stat
                label="Approval Rate"
                value={`${approvalRate}%`}
                hint={`${approved} auto-approved`}
                icon={CheckCircle2}
                tone="#059669"
              />
              <Stat
                label="In Human Review"
                value={inReview}
                hint="Routed to specialists"
                icon={Clock}
                tone="#d97706"
              />
              <Stat
                label="Avg Fraud Score"
                value={`${avgFraud}`}
                hint="0 = clean · 100 = high risk"
                icon={ShieldAlert}
                tone="#dc2626"
              />
            </div>

            <div className="grid cols-2" style={{ marginBottom: 18 }}>
              <Card title="Decision Distribution" icon={TrendingUp}>
                <div style={{ height: 230 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={58}
                        outerRadius={92}
                        paddingAngle={3}
                        stroke="none"
                      >
                        {pieData.map((d) => (
                          <Cell key={d.name} fill={d.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "#ffffff",
                          border: "1px solid #dde5f0",
                          borderRadius: 10,
                          color: "#0f1f3d",
                          boxShadow: "0 10px 30px -14px rgba(23,42,77,.25)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="tag-row" style={{ justifyContent: "center" }}>
                  {pieData.map((d) => (
                    <span key={d.name} className="chip">
                      <span className="dot" style={{ background: d.color }} /> {d.name} · {d.value}
                    </span>
                  ))}
                </div>
              </Card>

              <Card title="Composite vs Fraud Score" icon={Activity}>
                <div style={{ height: 262 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData} barGap={2}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e8edf5" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#64748b", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ fill: "rgba(29,78,216,0.06)" }}
                        contentStyle={{
                          background: "#ffffff",
                          border: "1px solid #dde5f0",
                          borderRadius: 10,
                          color: "#0f1f3d",
                          boxShadow: "0 10px 30px -14px rgba(23,42,77,.25)",
                        }}
                      />
                      <Bar dataKey="score" name="Composite" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="fraud" name="Fraud" fill="#dc2626" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>

            <Card
              title="Recent Applications"
              icon={FileStack}
              sub={portfolioValue > 0 ? `Approved book: ${formatINR(portfolioValue, { compact: true })}` : undefined}
            >
              <table className="table">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Reference</th>
                    <th>Amount</th>
                    <th>Composite</th>
                    <th>Fraud</th>
                    <th>Recommendation</th>
                    <th>Status</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => {
                    const persona = getPersona(a.personaId);
                    return (
                      <tr key={a.id} onClick={() => navigate(`/application/${a.id}`)}>
                        <td>
                          <div className="row">
                            <Avatar name={a.profile.fullName} color={persona?.accent ?? "#1d4ed8"} />
                            <div>
                              <div style={{ fontWeight: 600 }}>{a.profile.fullName}</div>
                              <div className="faint" style={{ fontSize: 12 }}>
                                {a.profile.designation}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="mono faint">{a.reference}</td>
                        <td>{formatINR(a.profile.loanAmount, { compact: true })}</td>
                        <td style={{ fontWeight: 700 }}>{Math.round(a.eligibility.compositeScore)}</td>
                        <td>
                          <span
                            className={`badge ${a.fraudScore >= 40 ? "red" : a.fraudScore >= 20 ? "amber" : "green"}`}
                          >
                            {a.fraudScore}
                          </span>
                        </td>
                        <td>
                          <DecisionBadge decision={a.eligibility.recommendation} />
                        </td>
                        <td>
                          <StatusBadge status={a.status} />
                        </td>
                        <td>
                          <ArrowUpRight size={16} className="faint" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>
          </>
        )}
      </div>
    </>
  );
}

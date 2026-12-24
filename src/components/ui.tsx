import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import type {
  ApplicationStatus,
  Decision,
  Severity,
} from "../types";

export function Avatar({ name, color }: { name: string; color: string }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div
      className="avatar"
      style={{
        background: `linear-gradient(135deg, ${color}, ${color}99)`,
        boxShadow: `0 8px 18px -8px ${color}`,
      }}
    >
      {initials}
    </div>
  );
}

const STATUS_MAP: Record<ApplicationStatus, { cls: string; label: string }> = {
  DRAFT: { cls: "gray", label: "Draft" },
  PROCESSING: { cls: "blue", label: "Processing" },
  APPROVED: { cls: "green", label: "Approved" },
  IN_REVIEW: { cls: "amber", label: "In Review" },
  DECLINED: { cls: "red", label: "Declined" },
};

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const s = STATUS_MAP[status];
  return <span className={`badge ${s.cls}`}>{s.label}</span>;
}

const DECISION_MAP: Record<Decision, { cls: string; label: string }> = {
  APPROVE: { cls: "green", label: "Recommend Approve" },
  REVIEW: { cls: "amber", label: "Needs Review" },
  DECLINE: { cls: "red", label: "Recommend Decline" },
};

export function DecisionBadge({ decision }: { decision: Decision }) {
  const d = DECISION_MAP[decision];
  return <span className={`badge ${d.cls}`}>{d.label}</span>;
}

export function SeverityIcon({ severity, size = 18 }: { severity: Severity; size?: number }) {
  if (severity === "pass") return <CheckCircle2 size={size} className="sev-pass" />;
  if (severity === "warn") return <AlertTriangle size={size} className="sev-warn" />;
  return <XCircle size={size} className="sev-fail" />;
}

export function Stat({
  label,
  value,
  hint,
  icon: Icon,
  tone = "var(--accent)",
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon?: LucideIcon;
  tone?: string;
}) {
  return (
    <div className="stat">
      <div className="label">
        {Icon && <Icon size={14} style={{ color: tone }} />}
        {label}
      </div>
      <div className="value">{value}</div>
      {hint && <div className="hint">{hint}</div>}
      {Icon && (
        <div className="spark">
          <Icon size={76} style={{ color: tone }} />
        </div>
      )}
    </div>
  );
}

export function ProgressBar({ value, tone }: { value: number; tone?: string }) {
  return (
    <div className="progress-track">
      <div
        className="progress-fill"
        style={{
          width: `${Math.max(0, Math.min(100, value))}%`,
          ...(tone ? { background: tone } : {}),
        }}
      />
    </div>
  );
}

/** SVG donut gauge for 0..100 scores. */
export function Gauge({
  value,
  size = 150,
  label = "score",
  color,
}: {
  value: number;
  size?: number;
  label?: string;
  color?: string;
}) {
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const offset = c - (pct / 100) * c;
  const auto = pct >= 68 ? "var(--green)" : pct >= 45 ? "var(--amber)" : "var(--red)";
  const col = color ?? auto;
  return (
    <div className="gauge-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-3)" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={col}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(.4,0,.2,1)" }}
        />
      </svg>
      <div className="gauge-label">
        <div className="big" style={{ color: col }}>
          {Math.round(pct)}
        </div>
        <div className="small">{label}</div>
      </div>
    </div>
  );
}

export function Card({
  title,
  icon: Icon,
  sub,
  children,
  style,
}: {
  title?: string;
  icon?: LucideIcon;
  sub?: ReactNode;
  children: ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <div className="card" style={style}>
      {title && (
        <div className="card-head">
          {Icon && (
            <span className="icon">
              <Icon size={17} />
            </span>
          )}
          <h3>{title}</h3>
          {sub && <span className="sub">{sub}</span>}
        </div>
      )}
      {children}
    </div>
  );
}

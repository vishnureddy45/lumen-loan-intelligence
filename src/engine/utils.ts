// Small, dependency-free helpers shared across pipeline stages.

export function formatINR(value: number, opts: { compact?: boolean } = {}): string {
  if (opts.compact) {
    if (value >= 1e7) return `₹${(value / 1e7).toFixed(2)} Cr`;
    if (value >= 1e5) return `₹${(value / 1e5).toFixed(2)} L`;
    if (value >= 1e3) return `₹${(value / 1e3).toFixed(1)}K`;
  }
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function formatPct(value: number, digits = 0): string {
  return `${value.toFixed(digits)}%`;
}

/** Equated Monthly Installment for a reducing-balance loan. */
export function calcEMI(principal: number, annualRatePct: number, tenureMonths: number): number {
  const r = annualRatePct / 12 / 100;
  if (r === 0) return principal / tenureMonths;
  const factor = Math.pow(1 + r, tenureMonths);
  return (principal * r * factor) / (factor - 1);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-x));
}

/** Levenshtein-based similarity in [0,1] — used for fuzzy name matching. */
export function similarity(a: string, b: string): number {
  const s = a.trim().toUpperCase();
  const t = b.trim().toUpperCase();
  if (!s.length && !t.length) return 1;
  const d: number[][] = Array.from({ length: s.length + 1 }, () => new Array(t.length + 1).fill(0));
  for (let i = 0; i <= s.length; i++) d[i][0] = i;
  for (let j = 0; j <= t.length; j++) d[0][j] = j;
  for (let i = 1; i <= s.length; i++) {
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
    }
  }
  const maxLen = Math.max(s.length, t.length) || 1;
  return 1 - d[s.length][t.length] / maxLen;
}

export function toNumber(raw: string | undefined): number {
  if (!raw) return 0;
  return Number(raw.replace(/[^0-9.-]/g, "")) || 0;
}

export function ageFromDob(dob: string): number {
  // dob format dd/mm/yyyy
  const [dd, mm, yyyy] = dob.split("/").map((x) => parseInt(x, 10));
  if (!yyyy) return 0;
  const now = new Date(2026, 11, 24); // demo "today"
  let age = now.getFullYear() - yyyy;
  const hadBirthday =
    now.getMonth() + 1 > mm || (now.getMonth() + 1 === mm && now.getDate() >= dd);
  if (!hadBirthday) age--;
  return age;
}

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export function isValidPan(pan: string): boolean {
  return PAN_REGEX.test(pan.trim().toUpperCase());
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

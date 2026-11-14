/** Durations the owner can grant an office from the dashboard. */
export type TermId = "trial14" | "month1" | "month3" | "month6" | "year1" | "custom";
export const TERMS: { id: TermId; label: string; source: "trial" | "contract"; days?: number; months?: number }[] = [
  { id: "trial14", label: "تجربة مجانية 14 يومًا", source: "trial", days: 14 },
  { id: "month1", label: "اشتراك شهر", source: "contract", months: 1 },
  { id: "month3", label: "اشتراك 3 أشهر", source: "contract", months: 3 },
  { id: "month6", label: "اشتراك 6 أشهر", source: "contract", months: 6 },
  { id: "year1", label: "اشتراك سنة", source: "contract", months: 12 },
  { id: "custom", label: "مدة يحددها المالك", source: "contract" },
];

/** End date (yyyy-mm-dd) for a term starting on `start` (yyyy-mm-dd); custom uses `customDays`. */
export function termEnd(start: string, term: TermId, customDays?: number): string | null {
  const t = TERMS.find((x) => x.id === term);
  const d = new Date(`${start}T00:00:00Z`);
  if (!t || Number.isNaN(d.getTime())) return null;
  if (t.months) { const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + t.months); const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); d.setUTCDate(Math.min(day, last)); }
  else { const days = t.days ?? customDays; if (!days || days < 1 || days > 3660 || !Number.isInteger(days)) return null; d.setUTCDate(d.getUTCDate() + days); }
  return d.toISOString().slice(0, 10);
}

/**
 * Owner-entered subscription after a contract request: free days + paid days and the amount paid.
 * Mirrors the server's subscription_from_contract: the last covered day is start + total − 1.
 */
export type Grant = { starts: string; free: number; paid: number; amount: number | null };
export function grantPlan(g: Grant): { total: number; lastDay: string; source: "trial" | "contract" } | { error: string } {
  const ints = [g.free, g.paid].every((n) => Number.isInteger(n) && n >= 0);
  if (!ints) return { error: "أدخل عدد أيام صحيحًا" };
  const total = g.free + g.paid;
  if (total < 1 || total > 3650) return { error: "مجموع الأيام يجب أن يكون بين 1 و3650" };
  if (g.amount != null && (!Number.isFinite(g.amount) || g.amount < 0)) return { error: "المبلغ غير صحيح" };
  if (g.paid > 0 && g.amount == null) return { error: "أدخل المبلغ المدفوع للأيام المدفوعة" };
  const d = new Date(`${g.starts}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return { error: "اختر تاريخ البداية" };
  d.setUTCDate(d.getUTCDate() + total - 1);
  return { total, lastDay: d.toISOString().slice(0, 10), source: g.paid === 0 ? "trial" : "contract" };
}

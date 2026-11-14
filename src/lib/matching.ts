// Request distribution rules. Must run on the server once a backend is connected;
// kept as a pure function so the same logic can move there unchanged.
export type Purpose = "rent" | "buy";
export type PropType = string;
export type OfficeStatus = "pending" | "needs_info" | "rejected" | "approved" | "suspended";
export type Entitlement = "trial_active" | "active" | "expired" | "cancel_scheduled";

export interface MatchRequest { city: string; districts: string[] | "all"; type: PropType; purpose: Purpose; status: "active" | "closed" | "expired" | "draft" }
export interface MatchOffice {
  status: OfficeStatus;
  entitlement: Entitlement;
  coverage: { city: string; districts: string[] | "all" }[];
  types: PropType[];
  purposes: Purpose[];
}

export function officeCanReceive(o: MatchOffice, r: MatchRequest): boolean {
  if (r.status !== "active") return false;
  if (o.status !== "approved") return false;
  if (o.entitlement === "expired") return false;
  // An empty list means the office receives every type / purpose in its cities.
  if ((o.types.length > 0 && !o.types.includes(r.type)) || (o.purposes.length > 0 && !o.purposes.includes(r.purpose))) return false;
  return o.coverage.some(
    (c) => c.city === r.city && (c.districts === "all" || r.districts === "all" || r.districts.some((d) => (c.districts as string[]).includes(d))),
  );
}

export const TRIAL_DAYS = 14;
/** Revoking approval removes history access; expiration only blocks new distribution. */
export function officeHistoryAccess(status: OfficeStatus): boolean { return status === 'approved'; }
export function trialEnd(approvedAtIso: string) {
  const d = new Date(approvedAtIso);
  d.setUTCDate(d.getUTCDate() + TRIAL_DAYS);
  return d.toISOString();
}

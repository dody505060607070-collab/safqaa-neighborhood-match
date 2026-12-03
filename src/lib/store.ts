import { useEffect, useSyncExternalStore } from "react";
import { SEED_OFFERS, SEED_PROPERTIES, SEED_REQUESTS, SEED_THREADS, type Offer, type Property, type Req, type Thread } from "./data";
import type { OfficeStatus, Entitlement } from "./matching";
import type { TeamMember, WorkTask, AdminEmployee, TaskDelivery } from "./work";
import type { AdminOffice } from './admin-data';
import type { CatalogOption } from './catalog-rules';
import { isDesignPreview } from './design-preview';
import { registerCatalogLabels } from './prefs';

export type Role = "client" | "office" | "admin";
export interface Draft { submissionId?: string; category?: "سكني" | "تجاري"; condition?: "new" | "used" | undefined; title?: string; attachments?: string[]; purpose?: Req["purpose"]; type?: Req["type"]; region?: string; city?: string; districts: string[]; allDistricts?: boolean; min?: number; max?: number; areaMin?: number; areaMax?: number; rooms?: number; baths?: number; family?: string; features: string[]; when?: string; notes?: string; agreed?: boolean; editingId?: string }
export interface AppState {
  catalogOptions: CatalogOption[];
  role: Role | null; phone: string | null; verified: boolean; name: string; email: string;
  requests: Req[]; offers: Offer[]; threads: Thread[]; properties: Property[];
  favorites: string[]; phoneShares: Record<string, string | null>; // officeId -> consent ISO or null (stopped)
  draft: Draft; afterAuth: string | null;
  /** Account type picked on this device just before signing in; applied once by cloud restore. */
  roleIntent?: "client" | "office" | null;
  office: { region?: string; manager?: string; email?: string; about?: string; address?: string; latitude?: number | null; longitude?: number | null; name: string; cr: string; fal: string; city: string; phone: string; status: OfficeStatus | "none"; entitlement: Entitlement; trialEndsAt: string | null; coverage: { city: string; districts: string[] | "all" }[]; types: string[]; purposes: string[]; docs: Record<string, string> };
  prefs: { push: boolean; email: boolean; whatsapp: boolean; marketing: boolean };
  tickets: { id: string; subject: string; body: string; status: "open" | "closed"; at: string }[];
  reports: { id: string; offerId: string; reason: string; at: string }[];
  blockedUsers: string[]; blockedByUsers: string[];
  cloudUser?: string | null;
  team: TeamMember[]; tasks: WorkTask[];
  employees: AdminEmployee[]; taskDeliveries: TaskDelivery[];
  adminOffices: AdminOffice[];
  adminMatches: { request_id: string; office_id: string }[];
}
const emptyDraft: Draft = { districts: [], features: [] };
const initial: AppState = {
  catalogOptions: [],
  role: null, phone: null, verified: false, name: "", email: "",
  // Live site starts empty: only real cloud data is shown. Samples exist only in the isolated design preview.
  requests: [], offers: [], threads: [], properties: [],
  favorites: [], phoneShares: {}, draft: emptyDraft, afterAuth: null,
  office: { name: "", cr: "", fal: "", city: "", phone: "", status: "none", entitlement: "trial_active", trialEndsAt: null, coverage: [], types: [], purposes: [], docs: {} },
  prefs: { push: false, email: true, whatsapp: false, marketing: false },
  tickets: [], reports: [], blockedUsers: [], blockedByUsers: [], team: [], tasks: [], employees: [], taskDeliveries: [], adminOffices: [], adminMatches: [],
};
const KEY = "safqa-state-v1";
let state: AppState = initial;
let hydrated = false;
let authChecked = false;
export function markAuthChecked() { if (authChecked) return; authChecked = true; state = { ...state }; subs.forEach((f) => f()); }
const subs = new Set<() => void>();
registerCatalogLabels(() => state.catalogOptions);
// Saving the whole state on every keystroke blocks typing; batch writes and flush when the page is hidden.
let persistTimer: ReturnType<typeof setTimeout> | undefined;
export function flushState() {
  if (persistTimer) { clearTimeout(persistTimer); persistTimer = undefined; }
  if (typeof window === "undefined" || isDesignPreview()) return;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* ignore */ }
}
function persistSoon() {
  if (typeof window === "undefined") return;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(flushState, 250);
}
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", flushState);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushState(); });
}
/** Drop sample rows an older version saved on this device, so only real data remains. */
function withoutSamples(s: AppState): AppState {
  const seedReq = new Set(SEED_REQUESTS.map((r) => r.id)), seedOffer = new Set(SEED_OFFERS.map((o) => o.id));
  const seedThread = new Set(SEED_THREADS.map((t) => t.id)), seedProp = new Set(SEED_PROPERTIES.map((p) => p.id));
  return { ...s,
    requests: (s.requests ?? []).filter((r) => !r.demo && !seedReq.has(r.id)),
    offers: (s.offers ?? []).filter((o) => !o.demo && !seedOffer.has(o.id)),
    threads: (s.threads ?? []).filter((t) => !seedThread.has(t.id)),
    properties: (s.properties ?? []).filter((p) => !seedProp.has(p.id)),
    name: s.name === "عبدالعزيز" && !s.cloudUser ? "" : s.name };
}
function load() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  if (isDesignPreview()) {
    authChecked = true;
    const officeView = location.pathname.startsWith('/office/') || new URLSearchParams(location.search).get('previewRole') === 'office';
    state = { ...initial, requests: SEED_REQUESTS, offers: SEED_OFFERS, threads: SEED_THREADS, properties: SEED_PROPERTIES, name: 'حساب توضيحي · بيانات تجريبية', role: officeView ? 'office' : 'client', verified: true, cloudUser: null,
      office: { ...initial.office, name: 'مكتب صفقة · بيانات تجريبية', status: 'approved', entitlement: 'trial_active', coverage: [{ city: 'بريدة', districts: 'all' }], types: ['apartment','villa'], purposes: ['rent','buy'] },
      draft: { purpose: 'rent', type: 'apartment', region: 'القصيم', city: 'بريدة', districts: ['الريان'], min: 25000, max: 35000, rooms: 3, baths: 2, features: ['مصعد'], submissionId: 'SF-1024' } };
    subs.forEach(f => f()); return;
  }
  try { const raw = localStorage.getItem(KEY); state = raw ? withoutSamples({ ...initial, ...JSON.parse(raw) }) : { ...state }; } catch { state = { ...state }; }
  subs.forEach((f) => f());
}
export function setState(fn: (s: AppState) => Partial<AppState>) {
  if (isDesignPreview()) return;
  const patch = fn(state);
  // Nothing actually changed: skip re-rendering every screen.
  if ((Object.keys(patch) as (keyof AppState)[]).every((k) => patch[k] === state[k])) return;
  state = { ...state, ...patch };
  persistSoon();
  subs.forEach((f) => f());
}
export const getState = () => state;
/** Keep only fields whose content differs, so background refreshes with identical data cause no re-render. */
export function changedOnly(next: Partial<AppState>, current: AppState = state): Partial<AppState> {
  const out: Partial<AppState> = {};
  for (const k of Object.keys(next) as (keyof AppState)[]) if (next[k] !== current[k] && JSON.stringify(next[k]) !== JSON.stringify(current[k])) (out as Record<string, unknown>)[k] = next[k];
  return out;
}
export function replaceState(next: AppState) { if (isDesignPreview()) return; state = next; persistSoon(); subs.forEach((f) => f()); }
export function subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; }
export function resetDraft() { setState(() => ({ draft: emptyDraft })); }
export function useApp(): AppState & { ready: boolean } {
  useEffect(load, []);
  const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
  const s = useSyncExternalStore(sub, () => state, () => initial);
  // `ready` goes through the store too: while the page hydrates it matches the server (false), avoiding a full re-render.
  const ready = useSyncExternalStore(sub, () => hydrated && authChecked, () => false);
  return { ...s, ready };
}
export function nextRequestId(reqs: Req[]) {
  // Globally unique across accounts (shared marketplace), still short and readable.
  let id = "";
  do { id = `SF-${Math.floor(100000 + Math.random() * 900000)}`; } while (reqs.some((r) => r.id === id));
  return id;
}
/** Acknowledge cloud saves before showing success; retries reuse the draft identity. */
export async function submitRequest(req: Req, editing = false) {
  // Only real signed-in accounts can submit; nothing is stored as a sample request.
  if (!getState().cloudUser) throw new Error("سجّل الدخول برقم جوالك لإرسال طلبك");
  const saved = await import("./market").then((m) => m.saveRequest(req));
  setState((st) => ({ requests: editing || st.requests.some((r) => r.id === saved.id)
    ? st.requests.map((r) => r.id === saved.id ? saved : r)
    : [saved, ...st.requests] }));
  return saved;
}

export const refreshWork = () => import("./work").then((m) => m.loadWork());
export const refreshAdminData = () => import('./admin-data').then(m => m.loadAdminData());
export const saveTeamMember = (email: string, role: string, remove = false) => import("./work").then((m) => m.manageMember(email, role, remove));
export const acceptTeamInvite = (id: string) => import("./work").then((m) => m.acceptInvite(id));
export const addWorkTask = (title: string, office: string | null, due: string, assignee: string | null) => import("./work").then((m) => m.createTask(title, office, due, assignee));
export const changeWorkTask = (id: string, status: string) => import("./work").then((m) => m.updateTask(id, status));
export const saveAdminEmployee = (input: { id?: string; name: string; phone: string; job_title: string; active: boolean }) => import('./work').then(m => m.saveEmployee(input));
export const saveDetailedTask = (input: import('./work').DetailedTask) => import('./work').then(m => m.saveDetailedTask(input));
export const resendWorkTask = (id: string, confirmed: boolean) => import('./work').then(m => m.resendTask(id, confirmed));

export const uploadPrivateAttachment = (file: File) => import("./attachments").then((m) => m.uploadFile(file));
export const getAttachmentUrl = (path: string) => import("./attachments").then((m) => m.openFile(path));
export function clearAccountState() { replaceState({ ...initial, role: null, verified: false, cloudUser: null, name: "", email: "", requests: [], offers: [], threads: [], properties: [] }); }

export const saveOfficeProfile = (office: AppState["office"]) => import("./market").then(m => m.saveOfficeProfile(office));
export const loadOfficeDetail = (id: string) => import("./admin-data").then(m => m.loadOfficeDetail(id));
export const updateOfficeStatus = (id: string, status: string, note: string) => import("./admin-data").then(m => m.updateOfficeStatus(id, status, note));
export const adminDeleteRequest = (id: string) => import("./admin-data").then(m => m.deleteRequest(id));
export const updateOfficeCoverage = (id: string, cities: string[]) => import("./admin-data").then(m => m.updateOfficeCoverage(id, cities));
export const loadAdminUsers = (q: string, offset: number, kind: "client" | "office" | "staff" | "" = "", limit = 50) => import("./admin-data").then(m => m.loadAdminUsers(q, offset, kind, limit));
export const makeClientFromUser = (user: string) => import("./admin-data").then(m => m.makeClient(user));
export const loadAdminUserDetail = (id: string) => import("./admin-data").then(m => m.loadUserDetail(id));
export const makeOfficeFromUser = (user: string, name: string, city: string, phone: string, approve: boolean) => import("./admin-data").then(m => m.makeOffice(user, name, city, phone, approve));
export const loadPublicOffice = (id: string) => import("./admin-data").then(m => m.loadPublicOffice(id));

export const refreshCatalog = () => import("./catalog").then(m => m.loadCatalog());
export const saveRequestOption = (input: CatalogOption) => import("./catalog").then(m => m.saveCatalogOption(input));
export const loadAdminOperations = () => import('./admin-operations').then(m => m.loadOperations());
export const saveAdminRecord = (...args: Parameters<typeof import('./admin-operations').saveRecord>) => import('./admin-operations').then(m => m.saveRecord(...args));
export const removeAdminRecord = (id: string) => import('./admin-operations').then(m => m.removeRecord(id));
export const changeSubscription = (...args: Parameters<typeof import('./admin-operations').changeSubscription>) => import('./admin-operations').then(m => m.changeSubscription(...args));
export const activateSubscription = (...args: Parameters<typeof import('./admin-operations').activateSubscription>) => import('./admin-operations').then(m => m.activateSubscription(...args));
export const grantSubscription = (...args: Parameters<typeof import('./admin-operations').grantSubscription>) => import('./admin-operations').then(m => m.grantSubscription(...args));
export const updateContract = (...args: Parameters<typeof import('./admin-operations').updateContract>) => import('./admin-operations').then(m => m.updateContract(...args));
export const decideReport = (...args: Parameters<typeof import('./admin-operations').decideReport>) => import('./admin-operations').then(m => m.decideReport(...args));
export const createMarketReport = (...args: Parameters<typeof import('./admin-operations').createReport>) => import('./admin-operations').then(m => m.createReport(...args));
export const createChatReport = (...args: Parameters<typeof import('./market').createConversationReport>) => import('./market').then(m => m.createConversationReport(...args));
export const blockChatUser = (id: string) => import('./market').then(m => m.blockMarketUser(id));
export const unblockChatUser = (id: string) => import('./market').then(m => m.unblockMarketUser(id));
export const decideConversationReport = (...args: Parameters<typeof import('./admin-operations').decideConversationReport>) => import('./admin-operations').then(m => m.decideConversationReport(...args));
export const loadMatchReasons = (id: string) => import('./admin-operations').then(m => m.matchReasons(id));
export const loadTickets = () => import('./support').then(m=>m.listTickets());
export const contactUserInApp = (user: string, subject: string, body: string) => import('./support').then(m => m.staffContactUser(user, subject, body));
export const updateSupportTicket = (...args: Parameters<typeof import('./support').updateTicket>) => import('./support').then(m=>m.updateTicket(...args));
export const loadTicketConversation = (id:string) => import('./support').then(m=>m.ticketConversation(id));
export const rateSupportTicket = (...args: Parameters<typeof import('./support').rateTicket>) => import('./support').then(m=>m.rateTicket(...args));
export const loadPeriodMetrics = (from:string,to:string) => import('./admin-operations').then(m=>m.periodMetrics(from,to));

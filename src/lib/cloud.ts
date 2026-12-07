// Syncs the per-user app state with Lovable Cloud when a real account is signed in.
// All app reads/writes still go through store.ts; this only mirrors it.
import { supabase } from "@/integrations/supabase/client";
import { startMarket, stopMarket } from "./market";
import { accountRole } from "./auth-access";
import { toE164 } from "./phone";
import { clearAccountState, getState, markAuthChecked, replaceState, subscribe, type AppState } from "./store";

let userId: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let applying = false;
let started = false;
let restoring: Promise<void> = Promise.resolve();
let lastPushed = "";

const SYNC_KEYS: (keyof AppState)[] = ["role", "name", "email", "phone", "properties", "favorites", "phoneShares", "draft", "office", "prefs", "tickets", "reports"];
const pick = (s: AppState) => Object.fromEntries(SYNC_KEYS.map((k) => [k, s[k]]));

async function onSignedIn(id: string, email: string | undefined, authPhone?: string) {
  userId = id;
  applying = true;
  try {
    const [stateResult, roleResult, officeResult] = await Promise.all([
      supabase.from("user_state").select("data").eq("user_id", id).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", id),
      supabase.from("office_profiles").select("*").eq("user_id", id).maybeSingle(),
    ]);
    if (stateResult.error || roleResult.error || officeResult.error) throw new Error("تعذّر استعادة الحساب؛ أعد تحميل الصفحة");
    if (userId !== id) return;
    const isAdmin = (roleResult.data ?? []).some((r) => r.role === "admin" || r.role === "super_admin");
    const clientByAdmin = (roleResult.data ?? []).some((r) => r.role === "client");
    const raw = stateResult.data?.data as Partial<AppState> | undefined;
    const saved = raw ? (({ requests: _r, offers: _o, threads: _t, ...rest }) => rest)(raw) : null;
    const local = getState();
    const explicit = local.roleIntent === 'office' || local.roleIntent === 'client';
    const intent = explicit ? local.roleIntent : local.cloudUser && local.cloudUser !== id ? null : local.role;
    if (local.cloudUser !== id) clearAccountState();
    const base = getState();
    const confirmed = authPhone ? toE164('+' + authPhone.replace(/^\+/, '')) : null;
    const profile = officeResult.data;
    const office = profile ? { ...base.office, ...(saved?.office ?? {}), name: profile.name, cr: profile.cr, fal: profile.fal, city: profile.city, phone: profile.phone, status: profile.status as AppState['office']['status'], coverage: profile.coverage as unknown as AppState['office']['coverage'], types: profile.types, purposes: profile.purposes, docs: profile.docs as Record<string, string> } : { ...base.office, ...(saved?.office ?? {}) };
    replaceState({ ...base, ...(saved ?? {}), office,
      // Only a name typed on this sign-in form may fill an empty account; never another account's or an old device name.
      name: (saved?.name ?? '').trim() || (local.cloudUser !== id && !local.verified ? local.name.trim() : ''), email: email || saved?.email || '',
      phone: confirmed ? (confirmed.startsWith('+966') ? confirmed.slice(4) : confirmed) : saved?.phone ?? null,
      team: [], tasks: [], employees: [], taskDeliveries: [], adminOffices: [], adminMatches: [],
      verified: true, cloudUser: id, afterAuth: local.afterAuth,
      role: accountRole(isAdmin, saved?.role, Boolean(profile), intent, explicit, clientByAdmin), roleIntent: null,
    });
  } finally { applying = false; }
  startMarket(id);
}
export async function restoreSignedInAccount(user: { id: string; email?: string; phone?: string }) {
  if (userId === user.id) await restoring;
  else { restoring = onSignedIn(user.id, user.email, user.phone); await restoring; }
  if (getState().cloudUser !== user.id) throw new Error('تعذّر استعادة الحساب');
}
export async function savePersonalState() { await push(); }
async function push() {
  if (!userId) return;
  const data = pick(getState()); const json = `${userId}:${JSON.stringify(data)}`;
  if (json === lastPushed) return; // nothing new to save
  const { error } = await supabase.from("user_state").upsert({ user_id: userId, data: data as never, updated_at: new Date().toISOString() });
  if (error) throw new Error("تعذّر حفظ بيانات الحساب");
  lastPushed = json;
}
export function startCloudSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  supabase.auth.onAuthStateChange((_e, session) => {
    const id = session?.user.id ?? null;
    if (id && id !== userId) { userId = id; restoring = new Promise<void>((resolve, reject) => setTimeout(() => onSignedIn(id, session?.user.email, session?.user.phone).then(resolve, reject), 0)); void restoring.then(markAuthChecked).catch(() => { userId = null; clearAccountState(); markAuthChecked(); }); }
    if (!id && userId) { userId = null; lastPushed = ""; clearTimeout(timer); stopMarket(); clearAccountState(); }
  });
  void supabase.auth.getSession().then(({ data }) => { if (!data.session) { if (getState().cloudUser || getState().role === 'admin') clearAccountState(); markAuthChecked(); } }).catch(() => { clearAccountState(); markAuthChecked(); });
  subscribe(() => { if (applying || !userId) return; clearTimeout(timer); timer = setTimeout(() => void push().catch(() => {}), 800); });
}
export async function cloudSignOut() { const uid = userId ?? getState().cloudUser; if (uid) await import("@/lib/push").then((m) => m.clearPushTokens(uid)); userId = null; clearTimeout(timer); stopMarket(); await supabase.auth.signOut(); clearAccountState(); }
export async function cloudDeleteData() { lastPushed = ""; if (userId) await supabase.from("user_state").delete().eq("user_id", userId); }
export async function uploadAttachment(file: File): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("signed-out");
  const path = `${data.user.id}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
  const { error } = await supabase.storage.from("attachments").upload(path, file);
  if (error) throw error;
  return path;
}

// Syncs the per-user app state with Lovable Cloud when a real account is signed in.
// All app reads/writes still go through store.ts; this only mirrors it.
import { supabase } from "@/integrations/supabase/client";
import { startMarket, stopMarket } from "./market";
import { clearAccountState, getState, markAuthChecked, replaceState, subscribe, type AppState } from "./store";

let userId: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let applying = false;
let started = false;

const SYNC_KEYS: (keyof AppState)[] = ["role", "name", "email", "phone", "properties", "favorites", "phoneShares", "draft", "office", "prefs", "tickets", "reports"];
const pick = (s: AppState) => Object.fromEntries(SYNC_KEYS.map((k) => [k, s[k]]));

async function onSignedIn(id: string, email: string | undefined) {
  userId = id;
  const [{ data: row }, { data: roles }] = await Promise.all([
    supabase.from("user_state").select("data").eq("user_id", id).maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", id),
  ]);
  const isAdmin = (roles ?? []).some((r) => r.role === "admin" || r.role === "super_admin");
  const raw = (row?.data ?? null) as Partial<AppState> | null;
  // Requests/offers/chats now live in the shared marketplace tables (market.ts), not in user_state.
  const saved = raw ? (({ requests: _r, offers: _o, threads: _t, ...rest }) => rest)(raw) : null;
  const local = getState();
  applying = true;
  replaceState({
    ...local, ...(saved ?? {}),
    email: email || saved?.email || "",
    team: [], tasks: [], employees: [], taskDeliveries: [], adminOffices: [], adminMatches: [],
    verified: true, cloudUser: id,
    role: isAdmin ? "admin" : (saved?.role === "admin" ? "client" : saved?.role ?? (local.role === "admin" ? "client" : local.role) ?? "client"),
  });
  applying = false;
  if (!saved) await push();
  startMarket(id);
}
async function push() {
  if (!userId) return;
  await supabase.from("user_state").upsert({ user_id: userId, data: pick(getState()) as never, updated_at: new Date().toISOString() });
}
export function startCloudSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  supabase.auth.onAuthStateChange((_e, session) => {
    const id = session?.user.id ?? null;
    if (id && id !== userId) { userId = id; setTimeout(() => void onSignedIn(id, session?.user.email).finally(markAuthChecked), 0); }
    if (!id && userId) { userId = null; stopMarket(); }
  });
  void supabase.auth.getSession().then(({ data }) => { if (!data.session) markAuthChecked(); }).catch(markAuthChecked);
  setTimeout(markAuthChecked, 4000);
  subscribe(() => { if (applying || !userId) return; clearTimeout(timer); timer = setTimeout(() => void push(), 800); });
}
export async function cloudSignOut() { const uid = userId; userId = null; clearTimeout(timer); stopMarket(); if (uid) await import("@/lib/push").then((m) => m.clearPushTokens(uid)).catch(() => {}); await supabase.auth.signOut(); clearAccountState(); }
export async function cloudDeleteData() { if (userId) await supabase.from("user_state").delete().eq("user_id", userId); }
export async function uploadAttachment(file: File): Promise<string> {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("signed-out");
  const path = `${data.user.id}/${Date.now()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
  const { error } = await supabase.storage.from("attachments").upload(path, file);
  if (error) throw error;
  return path;
}

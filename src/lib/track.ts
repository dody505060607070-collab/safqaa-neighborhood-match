// Lightweight first-party activity log for the admin dashboard (opens, page views, closes).
import { supabase } from "@/integrations/supabase/client";
import { hasAnalyticsConsent } from './consent';
let sid = ""; let started = false;
function session() {
  if (!sid) { try { sid = sessionStorage.getItem("safqa-sid") ?? ""; if (!sid) { sid = crypto.randomUUID(); sessionStorage.setItem("safqa-sid", sid); } } catch { sid = crypto.randomUUID(); } }
  return sid;
}
async function send(kind: "open" | "view" | "close", path: string) {
  if (!hasAnalyticsConsent()) return;
  try {
    const { data } = await supabase.auth.getSession();
    await supabase.from("app_events").insert({ session_id: session(), kind, path: path.slice(0, 190), user_id: data.session?.user.id ?? null });
  } catch { /* analytics must never break the app */ }
}
export function trackView(path: string) {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;
  if (!started) { started = true; void send("open", path); window.addEventListener("pagehide", () => void send("close", location.pathname)); }
  else void send("view", path);
}

// Live presence: every open app joins one shared room; the admin dashboard counts members.
let room: ReturnType<typeof supabase.channel> | null = null;
let lastPath = "/";
const watchers = new Set<(list: { path: string }[]) => void>();
function ensureRoom() {
  if (room) return room;
  const ch = supabase.channel("safqa-presence", { config: { presence: { key: session() } } });
  // Listeners must be attached before subscribe(); fan out to any number of watchers.
  ch.on("presence", { event: "sync" }, () => {
    const st = ch.presenceState<{ path: string }>();
    const list = Object.values(st).flatMap((v) => (v[0] ? [{ path: v[0].path }] : []));
    watchers.forEach((w) => w(list));
  });
  ch.subscribe((st) => { if (st === "SUBSCRIBED") void ch.track({ path: lastPath }); });
  room = ch;
  return ch;
}
export function joinPresence(path: string) {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) { if (room) { void supabase.removeChannel(room); room = null; } return; }
  lastPath = path;
  const had = !!room;
  const ch = ensureRoom();
  if (had) void ch.track({ path }).catch(() => {});
}
export function watchPresence(cb: (list: { path: string }[]) => void) {
  if (typeof window === "undefined") return () => {};
  watchers.add(cb);
  ensureRoom();
  return () => { watchers.delete(cb); };
}

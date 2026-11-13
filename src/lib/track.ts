// Lightweight first-party activity log for the admin dashboard (opens, page views, closes).
import { supabase } from "@/integrations/supabase/client";
let sid = ""; let started = false;
function session() {
  if (!sid) { try { sid = sessionStorage.getItem("safqa-sid") ?? ""; if (!sid) { sid = crypto.randomUUID(); sessionStorage.setItem("safqa-sid", sid); } } catch { sid = crypto.randomUUID(); } }
  return sid;
}
async function send(kind: "open" | "view" | "close", path: string) {
  try {
    const { data } = await supabase.auth.getSession();
    await supabase.from("app_events").insert({ session_id: session(), kind, path: path.slice(0, 190), user_id: data.session?.user.id ?? null });
  } catch { /* analytics must never break the app */ }
}
export function trackView(path: string) {
  if (typeof window === "undefined") return;
  if (!started) { started = true; void send("open", path); window.addEventListener("pagehide", () => void send("close", location.pathname)); }
  else void send("view", path);
}

// Live presence: every open app joins one shared room; the admin dashboard counts members.
let room: ReturnType<typeof supabase.channel> | null = null;
export function joinPresence(path: string) {
  if (typeof window === "undefined") return;
  if (!room) {
    room = supabase.channel("safqa-presence", { config: { presence: { key: session() } } });
    room.subscribe((st) => { if (st === "SUBSCRIBED") void room?.track({ path }); });
  } else void room.track({ path });
}
export function watchPresence(cb: (list: { path: string }[]) => void) {
  const ch = room ?? supabase.channel("safqa-presence", { config: { presence: { key: session() } } });
  ch.on("presence", { event: "sync" }, () => { const st = ch.presenceState<{ path: string }>(); cb(Object.values(st).flatMap((v) => (v[0] ? [{ path: v[0].path }] : []))); });
  if (!room) { room = ch; ch.subscribe((s) => { if (s === "SUBSCRIBED") void ch.track({ path: location.pathname }); }); }
}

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

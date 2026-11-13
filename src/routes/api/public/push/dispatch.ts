import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/firebase_messaging";

// Called every minute by a scheduled job: sends pending notifications as phone pushes.
export const Route = createFileRoute("/api/public/push/dispatch")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const lovableKey = process.env["LOVABLE_API_KEY"], fcmKey = process.env["FIREBASE_MESSAGING_API_KEY"];
        if (!lovableKey || !fcmKey) return new Response("push not configured", { status: 500 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const since = new Date(Date.now() - 24 * 3600e3).toISOString();
        const { data: items, error } = await supabaseAdmin.from("notifications")
          .select("id, user_id, title, body, link").is("pushed_at", null).gte("created_at", since).order("created_at").limit(100);
        if (error) return new Response(error.message, { status: 500 });
        let sent = 0;
        for (const n of items ?? []) {
          const { data: toks } = await supabaseAdmin.from("push_tokens").select("token").eq("user_id", n.user_id);
          for (const t of toks ?? []) {
            const res = await fetch(`${GATEWAY_URL}/v1/projects/_/messages:send`, {
              method: "POST",
              headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": fcmKey, "Content-Type": "application/json" },
              body: JSON.stringify({ message: { token: t.token, notification: { title: n.title, body: n.body }, data: { path: n.link ?? "/notifications" } } }),
            });
            if (res.ok) sent++;
            else {
              const txt = await res.text();
              if (res.status === 404 || (res.status === 400 && txt.includes("INVALID_ARGUMENT"))) await supabaseAdmin.from("push_tokens").delete().eq("token", t.token);
              else console.error(`FCM send failed [${res.status}]: ${txt}`);
            }
          }
          await supabaseAdmin.from("notifications").update({ pushed_at: new Date().toISOString() }).eq("id", n.id);
        }
        return Response.json({ processed: items?.length ?? 0, sent });
      },
    },
  },
});

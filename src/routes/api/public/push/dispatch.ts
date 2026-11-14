import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

import { loadWaCfg, waSendText } from "@/lib/wa-server";
import { notificationRecipient } from "@/lib/notification-recipient";

// Office delivery uses the nominated office phone; other accounts use the confirmed auth phone.
async function sendWhatsappNotifications(db: any) {
  const c = await loadWaCfg(db);
  if (!c) return { status: "not_configured" };
  const since = new Date(Date.now() - 24 * 3600e3).toISOString();
  const { data: items } = await db.from("notifications").select("id, user_id, title, body, link").is("whatsapp_sent_at", null).gte("created_at", since).order("created_at").limit(30);
  let sent = 0, skipped = 0;
  const origin = "https://safqaa.lovable.app";
  for (const n of items ?? []) {
    const [account, office] = await Promise.all([
      db.auth.admin.getUserById(n.user_id),
      db.from("office_profiles").select("phone").eq("user_id", n.user_id).maybeSingle(),
    ]);
    if (account.error || office.error) continue;
    const phone = notificationRecipient(office.data?.phone, account.data?.user?.phone);
    try {
      if (phone) { await waSendText(c, phone.replace(/\D/g, ""), `*${n.title}*\n${n.body ?? ""}\n\n${origin}${typeof n.link === "string" && n.link.startsWith("/") ? n.link : ""}`); sent++; } else skipped++;
      await db.from("notifications").update({ whatsapp_sent_at: new Date().toISOString() }).eq("id", n.id);
    } catch { /* leave pending; retried next minute */ }
  }
  return { sent, skipped };
}

const GATEWAY_URL = "https://connector-gateway.lovable.dev/firebase_messaging";

// Called every minute by a scheduled job: sends pending notifications as phone pushes.
export const Route = createFileRoute("/api/public/push/dispatch")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const lovableKey = process.env["LOVABLE_API_KEY"], fcmKey = process.env["FIREBASE_MESSAGING_API_KEY"];
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { dispatchTaskDeliveries } = await import("@/lib/task-delivery.server");
        await dispatchTaskDeliveries(supabaseAdmin);
        const { dispatchMorningReports } = await import('@/lib/morning-report.server');
        await dispatchMorningReports(supabaseAdmin);
        // Alert admins once when an office's subscription ends without renewal.
        await supabaseAdmin.rpc("notify_subscription_expiries").then(() => {}, () => {});
        const wa = await sendWhatsappNotifications(supabaseAdmin);
        if (!lovableKey || !fcmKey) return Response.json({ push: "not configured", wa });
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
        return Response.json({ processed: items?.length ?? 0, sent, wa });
      },
    },
  },
});

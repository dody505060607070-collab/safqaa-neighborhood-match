import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";

import { loadWaCfg, waSendText } from "@/lib/wa-server";
import { notificationRecipient } from "@/lib/notification-recipient";
import { SITE_URL } from '@/lib/site';

// Office delivery uses the nominated office phone; other accounts use the confirmed auth phone.
async function sendWhatsappNotifications(db: any) {
  const c = await loadWaCfg(db);
  if (!c) return { status: "not_configured" };
  const since = new Date(Date.now() - 24 * 3600e3).toISOString();
  const { data: items } = await db.from("notifications").select("id, user_id, title, body, link").is("whatsapp_sent_at", null).gte("created_at", since).order("created_at").limit(30);
  let sent = 0, skipped = 0;
  const origin = SITE_URL;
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

// Called every minute by a scheduled job: sends pending notifications as phone pushes.
export const Route = createFileRoute("/api/public/push/dispatch")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = await authenticateCronRequest(request);
        if (denied) return denied;
        const { deliverPush, hasPushProvider } = await import('@/lib/push-delivery.server');
        const env = { FCM_SERVICE_ACCOUNT_JSON: process.env['FCM_SERVICE_ACCOUNT_JSON'], APNS_KEY_P8: process.env['APNS_KEY_P8'], APNS_KEY_ID: process.env['APNS_KEY_ID'], APNS_TEAM_ID: process.env['APNS_TEAM_ID'], APNS_ENV: process.env['APNS_ENV'], APNS_BUNDLE_ID: process.env['APNS_BUNDLE_ID'], LOVABLE_API_KEY: process.env['LOVABLE_API_KEY'], FIREBASE_MESSAGING_API_KEY: process.env['FIREBASE_MESSAGING_API_KEY'] };
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { dispatchTaskDeliveries } = await import("@/lib/task-delivery.server");
        await dispatchTaskDeliveries(supabaseAdmin);
        const { dispatchMorningReports } = await import('@/lib/morning-report.server');
        await dispatchMorningReports(supabaseAdmin);
        // Alert admins once when an office's subscription ends without renewal.
        await supabaseAdmin.rpc("notify_subscription_expiries").then(() => {}, () => {});
        const wa = await sendWhatsappNotifications(supabaseAdmin);
        if (!hasPushProvider(env)) return Response.json({ push: "not configured", wa });
        const since = new Date(Date.now() - 24 * 3600e3).toISOString();
        const { data: items, error } = await supabaseAdmin.from("notifications")
          .select("id, user_id, title, body, link").is("pushed_at", null).gte("created_at", since).order("created_at").limit(100);
        if (error) return new Response(error.message, { status: 500 });
        let sent = 0;
        for (const n of items ?? []) {
          const { data: toks, error: tokenError } = await supabaseAdmin.from("push_tokens").select("token, platform").eq("user_id", n.user_id);
          if (tokenError) continue;
          let completed = !toks?.length;
          let pending = false;
          for (const t of toks ?? []) {
            const result = await deliverPush(env, t.token, t.platform, n);
            if (result === 'sent') { sent++; completed = true; }
            if (result === 'stale') { await supabaseAdmin.from('push_tokens').delete().eq('token', t.token).eq('user_id', n.user_id); completed = true; }
            if (result === 'failed' || result === 'skipped') pending = true;
          }
          if (completed && !pending) await supabaseAdmin.from("notifications").update({ pushed_at: new Date().toISOString() }).eq("id", n.id);
        }
        return Response.json({ processed: items?.length ?? 0, sent, wa });
      },
    },
  },
});

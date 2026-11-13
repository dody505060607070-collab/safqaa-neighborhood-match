// Real per-user notifications (written by database triggers) with live updates.
import { useEffect, useState } from "react";
import { Bell, BadgeCheck, FileText, Handshake, MessageCircle, Tag, type LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useApp } from "@/lib/store";
import { notifItems } from "@/lib/notifs";

export interface Notif { id: string; icon: LucideIcon; title: string; body: string; to: string; params?: Record<string, string>; unread: boolean; at?: string }
const ICONS: Record<string, LucideIcon> = { offer: Tag, offer_status: Tag, message: MessageCircle, request: FileText, office_status: BadgeCheck, office_pending: BadgeCheck, contract: Handshake };

export function useNotifications(): { items: Notif[]; unread: number; markAllRead: () => void; live: boolean } {
  const app = useApp();
  const uid = app.cloudUser ?? null;
  const [rows, setRows] = useState<Notif[] | null>(null);
  useEffect(() => {
    if (!uid) { setRows(null); return; }
    let alive = true;
    const load = async () => {
      const { data } = await supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(50);
      if (!alive || !data) return;
      setRows(data.map((n) => ({ id: n.id, icon: ICONS[n.kind] ?? Bell, title: n.title, body: n.body, to: n.link ?? "/notifications", unread: !n.read_at, at: n.created_at })));
    };
    void load();
    const ch = supabase.channel(`notifs-${uid}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${uid}` }, () => void load())
      .subscribe();
    return () => { alive = false; void supabase.removeChannel(ch); };
  }, [uid]);
  if (rows) {
    return {
      items: rows, unread: rows.filter((r) => r.unread).length, live: true,
      markAllRead: () => { setRows((r) => r?.map((x) => ({ ...x, unread: false })) ?? r); void supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null); },
    };
  }
  const demo = notifItems(app).map((n, i) => ({ ...n, id: `d${i}`, unread: true }));
  return { items: demo, unread: demo.length, live: false, markAllRead: () => {} };
}

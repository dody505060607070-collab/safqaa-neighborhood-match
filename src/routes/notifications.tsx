import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { useNotifications } from "@/lib/notifications";
import { useEffect } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Empty, MobileFrame, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/notifications")({ head: () => seo("الإشعارات", "آخر التحديثات على طلباتك."), component: () => <RequireAuth><Notifs /></RequireAuth> });
function Notifs() {
  const app = useApp();
  const nf = useNotifications();
  const items = nf.items;
  useEffect(() => { if (nf.unread) { const t = setTimeout(nf.markAllRead, 1200); return () => clearTimeout(t); } }, [nf.unread]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <MobileFrame>
      <TopBar title="الإشعارات" />
      <Body>
        {items.length === 0 ? <Empty icon={Bell} title="لا توجد إشعارات" /> : items.map((n, i) => (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          <Link key={n.id} to={n.to as any} params={n.params as any} className={"flex gap-3 rounded-[18px] border bg-card p-4 hover:border-gold" + (n.unread ? " border-gold/60" : "")}>
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold-soft"><n.icon className="size-5 text-accent-foreground" /></span>
            <div><p className="font-semibold">{n.title}</p><p className="text-sm text-muted-foreground">{n.body}</p>{n.at && <p className="mt-1 text-xs text-muted-foreground">{new Date(n.at).toLocaleString("ar-SA-u-nu-latn")}</p>}</div></Link>))}
      </Body>
    </MobileFrame>
  );
}

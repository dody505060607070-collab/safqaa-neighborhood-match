import { createFileRoute, Link } from "@tanstack/react-router";
import { Bell } from "lucide-react";
import { notifItems } from "@/lib/notifs";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Empty, MobileFrame, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/notifications")({ head: () => seo("الإشعارات", "آخر التحديثات على طلباتك."), component: () => <RequireAuth><Notifs /></RequireAuth> });
function Notifs() {
  const app = useApp();
  const items = notifItems(app);
  return (
    <MobileFrame>
      <TopBar title="الإشعارات" />
      <Body>
        {items.length === 0 ? <Empty icon={Bell} title="لا توجد إشعارات" /> : items.map((n, i) => (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          <Link key={i} to={n.to as any} params={n.params as any} className="flex gap-3 rounded-[18px] border bg-card p-4 hover:border-gold">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-gold-soft"><n.icon className="size-5 text-accent-foreground" /></span>
            <div><p className="font-semibold">{n.title}</p><p className="text-sm text-muted-foreground">{n.body}</p></div></Link>))}
      </Body>
    </MobileFrame>
  );
}

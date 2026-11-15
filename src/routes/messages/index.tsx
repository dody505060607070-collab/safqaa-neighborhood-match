import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, MessageCircle } from "lucide-react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, BottomNav, Empty, Initials, LinkBtn, MobileFrame, PageHead } from "@/components/safqa/ui";
import { officeById } from "@/lib/data";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/messages/")({ head: () => seo("الرسائل", "محادثاتك مع المكاتب العقارية."), component: () => <RequireAuth><Messages /></RequireAuth> });
function Messages() {
  const app = useApp();
  const office = app.role === "office";
  return (
    <MobileFrame>
      <PageHead title="الرسائل" sub={office ? "محادثاتك مع العملاء" : "محادثاتك مع المكاتب العقارية"} />
      <Body>
        {app.threads.length === 0 ? <Empty icon={MessageCircle} title="لا توجد محادثات بعد" desc="تبدأ المحادثة عند تواصلك مع مكتب بخصوص عرض" action={<LinkBtn to="/requests">طلباتي</LinkBtn>} /> :
          app.threads.map((t) => { const o = officeById(t.officeId)!; const last = [...t.messages].reverse().find((m) => m.text); const name = office ? `عميل • ${t.requestId}` : o.name; return (
            <Link key={t.id} to="/messages/$id" params={{ id: t.id }} className="flex gap-3 rounded-[26px] border bg-card p-4 hover:border-gold">
              <Initials name={name} />
              <div className="min-w-0 flex-1"><div className="flex items-center justify-between"><span className="flex items-center gap-1 font-bold">{name}{!office && o.verified && <BadgeCheck className="size-4 text-gold" />}</span><span className="text-xs text-muted-foreground">{t.messages.at(-1)?.at}</span></div>
                <p className="line-clamp-2 text-sm text-muted-foreground">{last?.text ?? "ابدأ المحادثة"}</p></div>
              {t.unread > 0 && <span className="grid size-6 place-items-center self-center rounded-full bg-primary text-xs text-primary-foreground" aria-label={`${t.unread} غير مقروءة`}>{t.unread}</span>}
            </Link>); })}
      </Body>
      <BottomNav kind={office ? "office" : "client"} />
    </MobileFrame>
  );
}

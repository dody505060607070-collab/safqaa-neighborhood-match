import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { HelpCircle, LifeBuoy, Plus } from "lucide-react";
import { Body, Card, Empty, LinkBtn, MobileFrame, Pill, Section, TopBar } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { listTickets, TICKET_STATUS } from "@/lib/support";

export const Route = createFileRoute("/support/")({ head: () => seo("الدعم والمساعدة", "تذاكر الدعم والشكاوى."), component: Support });
function Support() {
  const app = useApp();
  const { data: tickets = [], isLoading } = useQuery({ queryKey: ["tickets", app.cloudUser], queryFn: listTickets, enabled: !!app.cloudUser });
  const mine = tickets.filter((t) => t.user_id === app.cloudUser);
  return (
    <MobileFrame>
      <TopBar title="الدعم والمساعدة" />
      <Body>
        <div className="grid grid-cols-2 gap-3"><LinkBtn to="/support/new"><Plus className="size-5" />تذكرة أو شكوى</LinkBtn><LinkBtn to="/help/faq" variant="outline"><HelpCircle className="size-5" />الأسئلة</LinkBtn></div>
        <Section title="تذاكري">
          {!app.cloudUser ? <Empty icon={LifeBuoy} title="سجّل الدخول برقم جوالك" desc="بعد الدخول تظهر تذاكرك وردود الإدارة هنا" />
          : isLoading ? <div className="skeleton h-24" />
          : mine.length === 0 ? <Empty icon={LifeBuoy} title="لا توجد تذاكر" desc="أرسل تذكرة أو شكوى وسيتابعها فريق الإدارة" /> : mine.map((t) => (
            <Card key={t.id}><div className="flex items-center justify-between"><span className="ltr text-xs text-muted-foreground">{t.ref}</span><Pill tone={t.status === "closed" ? "success" : "gold"}>{TICKET_STATUS[t.status]}</Pill></div>
              <p className="mt-1 font-bold">{t.category}: {t.subject}</p><p className="line-clamp-2 text-sm text-muted-foreground">{t.body}</p>
              {t.reply && <p className="mt-2 rounded-[10px] bg-muted p-2 text-sm"><b>رد الإدارة:</b> {t.reply}</p>}
              <p className="mt-1 text-xs text-muted-foreground">{dateAr(t.created_at)}</p></Card>))}
        </Section>
      </Body>
    </MobileFrame>
  );
}

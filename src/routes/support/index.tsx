import { createFileRoute } from "@tanstack/react-router";
import { HelpCircle, LifeBuoy, Plus } from "lucide-react";
import { Body, Card, Empty, LinkBtn, MobileFrame, Pill, Section, TopBar } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/support/")({ head: () => seo("الدعم والمساعدة", "تذاكر الدعم والمساعدة."), component: Support });
function Support() {
  const app = useApp();
  return (
    <MobileFrame>
      <TopBar title="الدعم والمساعدة" />
      <Body>
        <div className="grid grid-cols-2 gap-3"><LinkBtn to="/support/new"><Plus className="size-5" />تذكرة جديدة</LinkBtn><LinkBtn to="/help/faq" variant="outline"><HelpCircle className="size-5" />الأسئلة</LinkBtn></div>
        <Section title="تذاكري">
          {app.tickets.length === 0 ? <Empty icon={LifeBuoy} title="لا توجد تذاكر" desc="أرسل تذكرة وسيتابعها فريق الدعم" /> : app.tickets.map((t) => (
            <Card key={t.id}><div className="flex items-center justify-between"><span className="ltr text-xs text-muted-foreground">{t.id}</span>{t.status === "open" ? <Pill tone="gold">مفتوحة</Pill> : <Pill tone="success">مغلقة</Pill>}</div>
              <p className="mt-1 font-bold">{t.subject}</p><p className="line-clamp-2 text-sm text-muted-foreground">{t.body}</p><p className="mt-1 text-xs text-muted-foreground">{dateAr(t.at)}</p></Card>))}
        </Section>
      </Body>
    </MobileFrame>
  );
}

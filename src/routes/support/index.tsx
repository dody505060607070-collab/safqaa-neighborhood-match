import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { HelpCircle, LifeBuoy, Plus } from "lucide-react";
import { Body, BottomNav, Btn, Card, Empty, LinkBtn, MobileFrame, Pill, Section, TopBar } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp, loadTickets, loadTicketConversation, rateSupportTicket } from "@/lib/store";
import { listTickets, TICKET_STATUS } from "@/lib/support";

export const Route = createFileRoute("/support/")({ head: () => seo("الدعم والمساعدة", "تذاكر الدعم والشكاوى."), component: Support });
function Support() {
  const app = useApp();
  const { data: tickets = [], isLoading } = useQuery({ queryKey: ["tickets", app.cloudUser], queryFn: loadTickets, enabled: !!app.cloudUser });
  const mine = tickets.filter((t) => t.user_id === app.cloudUser);
  return (
    <MobileFrame>
      <TopBar title={app.role === "office" ? "مركز المساعدة" : "الدعم والمساعدة"} back={app.role !== "office"} />
      <Body>
        <div className="grid grid-cols-2 gap-3"><LinkBtn to="/support/new"><Plus className="size-5" />تذكرة أو شكوى</LinkBtn><LinkBtn to="/help/faq" variant="outline"><HelpCircle className="size-5" />الأسئلة</LinkBtn></div>
        <Section title="تذاكري">
          {!app.cloudUser ? <Empty icon={LifeBuoy} title="سجّل الدخول برقم جوالك" desc="بعد الدخول تظهر تذاكرك وردود الإدارة هنا" />
          : isLoading ? <div className="skeleton h-24" />
          : mine.length === 0 ? <Empty icon={LifeBuoy} title="لا توجد تذاكر" desc="أرسل تذكرة أو شكوى وسيتابعها فريق الإدارة" /> : mine.map((t) => (
            <Card key={t.id}><div className="flex items-center justify-between"><span className="ltr text-xs text-muted-foreground">{t.ref}</span><Pill tone={t.status === "closed" ? "success" : "gold"}>{TICKET_STATUS[t.status]}</Pill></div>
              <p className="mt-1 font-bold"><span>{t.category}</span>: <span data-user-content>{t.subject}</span></p><p className="line-clamp-2 text-sm text-muted-foreground">{t.body}</p>
              <TicketHistory id={t.id}/>{t.status==="closed"&&<div className="mt-3"><p className="text-sm">تقييم رضاك</p><div className="flex gap-2">{[1,2,3,4,5].map(score=><Btn key={score} variant="outline" className="size-10 p-0" aria-label={`تقييم ${score}`} onClick={async()=>{try{await rateSupportTicket(t.id,t.closure_version,score);alert("شكرًا لتقييمك");}catch(e){alert(e instanceof Error?e.message:"تعذّر");}}}>{score}</Btn>)}</div></div>}
              <p className="mt-1 text-xs text-muted-foreground">{dateAr(t.created_at)}</p></Card>))}
        </Section>
      </Body>
      {app.role === "office" && <BottomNav kind="office" />}
    </MobileFrame>
  );
}

function TicketHistory({id}:{id:string}){const h=useQuery({queryKey:["ticket-history",id],queryFn:()=>loadTicketConversation(id)});return <div className="divide-y">{(h.data??[]).map(r=><div key={r.id} className="py-2"><p data-user-content className="whitespace-pre-wrap text-sm">{r.body}</p><p className="text-xs text-muted-foreground">{dateAr(r.created_at)}</p></div>)}</div>;}

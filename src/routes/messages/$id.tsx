import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, Paperclip, Phone, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { BackButton, Btn, Empty, Initials, LinkBtn, MobileFrame, Sheet } from "@/components/safqa/ui";
import apt from "@/assets/apartment.jpg";
import { officeById } from "@/lib/data";
import { price } from "@/lib/format";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/messages/$id")({ head: () => seo("محادثة", "محادثة مرتبطة بطلبك."), component: () => <RequireAuth><Chat /></RequireAuth> });
function Chat() {
  const { id } = Route.useParams();
  const app = useApp();
  const t = app.threads.find((x) => x.id === id);
  const [text, setText] = useState("");
  const [share, setShare] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (t?.unread) setState((s) => ({ threads: s.threads.map((x) => (x.id === id ? { ...x, unread: 0 } : x)) })); }, [t?.unread, id]);
  useEffect(() => end.current?.scrollIntoView(), [t?.messages.length]);
  if (!t) return <MobileFrame><div className="p-6"><Empty title="المحادثة غير متاحة" action={<LinkBtn to="/messages">الرسائل</LinkBtn>} /></div></MobileFrame>;
  const o = officeById(t.officeId)!;
  const shared = app.phoneShares[t.officeId];
  const now = () => new Intl.DateTimeFormat("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" }).format(new Date());
  const send = (msg: string) => { if (!msg.trim()) return; setState((s) => ({ threads: s.threads.map((x) => (x.id === id ? { ...x, messages: [...x.messages, { from: "me", text: msg.trim(), at: now() }] } : x)) })); setText(""); };
  return (
    <MobileFrame>
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b bg-card px-2 py-2">
        <BackButton to="/messages" /><Initials name={o.name} size={40} />
        <Link to="/offices/$id" params={{ id: o.id }} className="flex-1"><div className="flex items-center gap-1 font-bold">{o.name}<BadgeCheck className="size-4 text-gold" /></div><div className="text-xs text-muted-foreground">بخصوص الطلب <span className="ltr">{t.requestId}</span></div></Link>
      </header>
      <main className="flex-1 space-y-3 p-4" aria-live="polite">
        <p className="mx-auto w-fit rounded-full bg-muted px-3 py-1 text-xs">اليوم</p>
        {t.messages.map((m, i) => {
          const offer = m.offerId ? app.offers.find((x) => x.id === m.offerId) : undefined;
          return (
            <div key={i} className={`flex ${m.from === "me" ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[80%] rounded-[18px] p-3 text-sm ${m.from === "me" ? "rounded-ss-md bg-gold-soft" : "rounded-se-md border bg-card"}`}>
                {offer ? <Link to="/offers/$id" params={{ id: offer.id }} className="flex gap-2"><img src={apt} alt="" className="h-14 w-16 rounded-[10px] object-cover" /><div><div className="text-xs">عرض مناسب لطلبك</div><div className="font-bold text-primary">{price(offer.price, offer.period)}</div><div className="text-xs">{offer.area}م² • {offer.rooms} غرف</div></div></Link> : <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                <div className="mt-1 text-[10px] text-muted-foreground">{m.at}</div>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </main>
      <div className="sticky bottom-0 space-y-2 border-t bg-card p-3 safe-bottom">
        {app.role !== "office" && <button onClick={() => setShare(true)} className="flex w-full items-center gap-3 rounded-[14px] border border-gold bg-gold-soft/50 p-3 text-start">
          <Phone className="size-5 text-primary" /><span className="flex-1"><span className="block text-sm font-bold">{shared ? "رقمك مُشارك مع هذا المكتب" : "مشاركة رقم الجوال"}</span><span className="block text-xs text-muted-foreground">{shared ? "اضغط لإيقاف المشاركة المستقبلية" : "اختياري وبموافقتك لتسهيل التنسيق"}</span></span></button>}
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-center gap-2">
          <button type="button" aria-label="إرفاق ملف" onClick={() => fileRef.current?.click()} className="grid size-12 place-items-center rounded-full hover:bg-muted"><Paperclip className="size-5" /></button>
          <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { if (f.size > 10e6) toast.error("الحد الأقصى للملف 10 ميجابايت"); else send(`📎 ${f.name}`); } e.target.value = ""; }} />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب رسالتك..." aria-label="الرسالة" className="h-12 flex-1 rounded-full border bg-background px-4 outline-none focus:border-gold" />
          <button type="submit" aria-label="إرسال" disabled={!text.trim()} className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"><Send className="size-5 -scale-x-100" /></button>
        </form>
      </div>
      <Sheet open={share} onClose={() => setShare(false)} title={shared ? "إيقاف مشاركة الرقم" : "مشاركة رقم الجوال"}>
        {shared ? <>
          <p className="mb-4 text-sm text-muted-foreground">شاركت رقمك مع {o.name}. إيقاف المشاركة يمنع ظهوره مستقبلًا، لكنه لا يمحو نسخة سبق أن رآها المكتب.</p>
          <Btn variant="danger" onClick={() => { setState((s) => ({ phoneShares: { ...s.phoneShares, [t.officeId]: null } })); setShare(false); toast("تم إيقاف المشاركة"); }}>إيقاف المشاركة</Btn></> : <>
          <p className="mb-2 text-sm">سيظهر رقمك <span className="ltr font-bold">+966 {app.phone}</span> لـ <b>{o.name}</b> فقط.</p>
          <p className="mb-4 text-sm text-muted-foreground">نسجّل موافقتك مع وقتها، ويمكنك إيقاف المشاركة المستقبلية في أي وقت.</p>
          <Btn onClick={() => { setState((s) => ({ phoneShares: { ...s.phoneShares, [t.officeId]: new Date().toISOString() } })); setShare(false); toast.success("تمت مشاركة رقمك مع المكتب"); }}>أوافق على مشاركة رقمي</Btn></>}
      </Sheet>
    </MobileFrame>
  );
}

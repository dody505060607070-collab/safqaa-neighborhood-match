import { phoneDisplay, toE164 } from "@/lib/phone";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BadgeCheck, MessageCircle, Paperclip, Phone, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { BackButton, Btn, Empty, Initials, LinkBtn, MobileFrame, Sheet } from "@/components/safqa/ui";
import apt from "@/assets/apartment.webp";
import { officeById } from "@/lib/data";
import { price } from "@/lib/format";
import { seo } from "@/lib/seo";
import { Attachments } from "@/components/safqa/attachments";
import { setState, uploadPrivateAttachment, useApp } from "@/lib/store";

export const Route = createFileRoute("/messages/$id")({ head: () => seo("محادثة", "محادثة مرتبطة بطلبك."), component: () => <RequireAuth><Chat /></RequireAuth> });
function Chat() {
  const { id } = Route.useParams();
  const app = useApp();
  const t = app.threads.find((x) => x.id === id);
  const [text, setText] = useState("");
  const [share, setShare] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  useEffect(() => { if (t?.unread) setState((s) => ({ threads: s.threads.map((x) => (x.id === id ? { ...x, unread: 0 } : x)) })); }, [t?.unread, id]);
  useEffect(() => end.current?.scrollIntoView(), [t?.messages.length]);
  if (!t) return <MobileFrame><div className="p-6"><Empty title="المحادثة غير متاحة" action={<LinkBtn to="/messages">الرسائل</LinkBtn>} /></div></MobileFrame>;
  const o = officeById(t.officeId);
  if (!o) return null;
  const shared = app.phoneShares[t.officeId];
  const asOffice = app.role === "office" && t.officeId === "me";
  const now = () => new Intl.DateTimeFormat("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" }).format(new Date());
  const send = (msg: string) => { if (!msg.trim()) return; setState((s) => ({ threads: s.threads.map((x) => (x.id === id ? { ...x, messages: [...x.messages, { from: "me", text: msg.trim(), at: now() }] } : x)) })); setText(""); };
  return (
    <MobileFrame>
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b bg-card px-2 py-2">
        <BackButton to="/messages" />
        {asOffice ? <><Initials name="صاحب الطلب" size={40} />
          <Link to="/office/requests/$id" params={{ id: t.requestId }} className="flex-1"><div className="font-bold">صاحب الطلب</div><div className="text-xs text-muted-foreground">بخصوص الطلب <span className="ltr">{t.requestId}</span></div></Link></>
        : <><Initials name={o.name} size={40} />
          <Link to="/offices/$id" params={{ id: o.id }} className="flex-1"><div className="flex items-center gap-1 font-bold">{o.name}{o.verified && <BadgeCheck className="size-4 text-gold" />}</div><div className="text-xs text-muted-foreground">بخصوص الطلب <span className="ltr">{t.requestId}</span></div></Link></>}
      </header>
      <main className="flex-1 space-y-3 p-4" aria-live="polite">
        {t.messages.length === 0 && <p className="mx-auto max-w-xs rounded-[22px] border border-dashed border-gold/50 p-3 text-center text-xs text-muted-foreground">{asOffice ? "ابدأ بالتعريف بمكتبك وما لديك مما يناسب الطلب. يصل إشعار لصاحب الطلب، ويظهر رقمه لك فقط إذا شاركه." : "لا توجد رسائل بعد."}</p>}
        {t.messages.length > 0 && <p className="mx-auto w-fit rounded-full bg-muted px-3 py-1 text-xs">اليوم</p>}
        {t.messages.map((m, i) => {
          const offer = m.offerId ? app.offers.find((x) => x.id === m.offerId) : undefined;
          return (
            <div key={i} className={`flex ${m.from === "me" ? "justify-start" : "justify-end"}`}>
              <div className={`max-w-[80%] rounded-[26px] p-3 text-sm ${m.from === "me" ? "rounded-ss-md bg-gold-soft" : "rounded-se-md border bg-card"}`}>
                {offer ? <Link to="/offers/$id" params={{ id: offer.id }} className="flex gap-2"><img src={apt} alt="" loading="lazy" decoding="async" width={1024} height={768} className="h-14 w-16 rounded-[28px] object-cover" /><div><div className="text-xs">عرض مناسب لطلبك</div><div className="font-bold text-primary">{price(offer.price, offer.period)}</div><div className="text-xs">{offer.area}م² • {offer.rooms} غرف</div></div></Link> : <MessageText text={m.text} />}
                <Attachments paths={m.attachments} /><div className="mt-1 text-[10px] text-muted-foreground">{m.at}</div>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </main>
      <div className="sticky bottom-0 space-y-2 border-t bg-card p-3 safe-bottom">
        {app.role !== "office" && <button onClick={() => setShare(true)} className="flex w-full items-center gap-3 rounded-[22px] border border-gold bg-gold-soft/50 p-3 text-start">
          <Phone className="size-5 text-primary" /><span className="flex-1"><span className="block text-sm font-bold">{shared ? "رقمك مُشارك مع هذا المكتب" : "مشاركة رقم الجوال"}</span><span className="block text-xs text-muted-foreground">{shared ? "اضغط لإيقاف المشاركة المستقبلية" : "اختياري وبموافقتك لتسهيل التنسيق"}</span></span></button>}
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex items-center gap-2">
          <input ref={picker} type="file" className="hidden" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (!file) return; setUploading(true); try { const path = await uploadPrivateAttachment(file); setState((s) => ({ threads: s.threads.map((x) => x.id === id ? { ...x, messages: [...x.messages, { from: "me", text: "", at: now(), attachments: [path] }] } : x) })); } catch(e) { toast.error(e instanceof Error ? e.message : "تعذّر رفع الملف"); } finally { setUploading(false); } }} />
          <Btn type="button" variant="ghost" aria-label="إرفاق ملف" title="إرفاق ملف" loading={uploading} disabled={!app.cloudUser || !t.requestId.startsWith("SF-") || ["aldiyar", "almaskan", "alofoq"].includes(t.officeId)} onClick={() => picker.current?.click()} className="size-12 w-12 shrink-0 px-0"><Paperclip className="size-5" /></Btn>
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="اكتب رسالتك..." aria-label="الرسالة" className="h-12 flex-1 rounded-full border bg-background px-4 outline-none focus:border-gold" />
          <button type="submit" aria-label="إرسال" disabled={!text.trim()} data-flow="primary" className="flow-btn grid size-12 place-items-center rounded-full bg-primary text-primary-foreground disabled:opacity-40"><Send className="size-5 -scale-x-100" /></button>
        </form>
      </div>
      <Sheet open={share} onClose={() => setShare(false)} title={shared ? "إيقاف مشاركة الرقم" : "مشاركة رقم الجوال"}>
        {shared ? <>
          <p className="mb-4 text-sm text-muted-foreground">شاركت رقمك مع {o.name} في هذه المحادثة. إيقاف المشاركة يسجّل رغبتك، لكنه لا يمحو الرسالة التي وصلت للمكتب.</p>
          <Btn variant="danger" onClick={() => { setState((s) => ({ phoneShares: { ...s.phoneShares, [t.officeId]: null } })); setShare(false); toast("تم إيقاف المشاركة"); }}>إيقاف المشاركة</Btn></> : <>
          <p className="mb-2 text-sm">سيظهر رقمك <span className="ltr font-bold">{phoneDisplay(app.phone)}</span> لـ <b>{o.name}</b> فقط.</p>
          <p className="mb-4 text-sm text-muted-foreground">يُرسل رقمك في هذه المحادثة ليتواصل معك المكتب مباشرة عبر الاتصال أو واتساب.</p>
          <Btn disabled={!toE164(app.phone ?? "")} onClick={() => { setState((s) => ({ phoneShares: { ...s.phoneShares, [t.officeId]: new Date().toISOString() } })); send(`رقم جوالي للتواصل: ${toE164(app.phone ?? "")}`); setShare(false); toast.success("أُرسل رقمك إلى المكتب في المحادثة"); }}>أوافق على مشاركة رقمي</Btn></>}
      </Sheet>
    </MobileFrame>
  );
}

/** Shows message text; a shared phone number becomes call / WhatsApp buttons. */
function MessageText({ text }: { text: string }) {
  const m = text.match(/\+\d{9,15}/);
  const phone = m?.[0];
  return (
    <>
      <p className="whitespace-pre-wrap break-words">{text}</p>
      {phone && <span className="mt-2 flex flex-wrap gap-2">
        <a href={`tel:${phone}`} data-flow="primary" className="flow-btn inline-flex h-9 items-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground"><Phone className="size-3.5" />اتصال</a>
        <a href={`https://wa.me/${phone.slice(1)}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1 rounded-full border border-gold px-3 text-xs font-semibold"><MessageCircle className="size-3.5" />واتساب</a>
      </span>}
    </>
  );
}

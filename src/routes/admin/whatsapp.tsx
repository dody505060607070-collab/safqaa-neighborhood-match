import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, QrCode } from "lucide-react";
import { AdminShell } from "@/components/safqa/admin";
import { seo } from "@/lib/seo";
import { fetchWhatsappQr, getWhatsappStatus, saveWhatsappConfig } from "@/lib/whatsapp.functions";

export const Route = createFileRoute("/admin/whatsapp")({ head: () => seo("ربط واتساب", "ربط رقم واتساب عبر خادمك ومسح رمز QR."), component: WhatsApp });
const EVENTS = ["عرض جديد للعميل", "طلب جديد في نطاق المكتب", "اعتماد المكتب أو رفضه", "قرب انتهاء التجربة أو الاشتراك", "التقرير الصباحي للإدارة"];
const input = "w-full rounded-[12px] border bg-background px-3 py-2 text-sm";

function WhatsApp() {
  const save = useServerFn(saveWhatsappConfig), status = useServerFn(getWhatsappStatus), getQr = useServerFn(fetchWhatsappQr);
  const [f, setF] = useState({ provider: "evolution", api_url: "", instance: "", api_key: "" });
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { status().then((s) => { if (s) { setF((p) => ({ ...p, provider: s.provider, api_url: s.api_url, instance: s.instance })); setSaved(true); } }).catch(() => {}); }, []);

  const onSave = async () => {
    setBusy(true); setMsg(null);
    try { await save({ data: f }); setSaved(true); setF((p) => ({ ...p, api_key: "" })); setMsg("حُفظت البيانات على الخادم."); }
    catch (e: any) { setMsg(e?.message ?? "تعذّر الحفظ"); } finally { setBusy(false); }
  };
  const onQr = async () => {
    setBusy(true); setMsg(null); setQr(null);
    try { const r = await getQr(); setQr(r.qr); setMsg(r.error ?? (r.state === "open" ? "الرقم مربوط بالفعل ✓" : r.qr ? "امسح الرمز من واتساب ← الأجهزة المرتبطة" : null)); }
    catch (e: any) { setMsg(e?.message ?? "تعذّر الاتصال بالخادم"); } finally { setBusy(false); }
  };

  return (
    <AdminShell title="واتساب">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-3 rounded-[18px] border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold"><MessageCircle className="size-5 text-success" />بيانات خادم واتساب</h2>
          <label className="block text-sm font-semibold">نوع البرنامج
            <select className={input} value={f.provider} onChange={(e) => setF({ ...f, provider: e.target.value })}><option value="evolution">Evolution API</option><option value="waha">WAHA</option></select>
          </label>
          <label className="block text-sm font-semibold">رابط الـ API (API URL)<input dir="ltr" className={input} placeholder="https://wa.example.com" value={f.api_url} onChange={(e) => setF({ ...f, api_url: e.target.value })} /></label>
          <label className="block text-sm font-semibold">اسم الـ Instance<input dir="ltr" className={input} value={f.instance} onChange={(e) => setF({ ...f, instance: e.target.value })} /></label>
          <label className="block text-sm font-semibold">مفتاح الـ API (API Key)<input dir="ltr" type="password" autoComplete="off" className={input} placeholder={saved ? "محفوظ — اتركه فارغًا لعدم التغيير" : ""} value={f.api_key} onChange={(e) => setF({ ...f, api_key: e.target.value })} /></label>
          <p className="text-xs text-muted-foreground">المفتاح يُحفظ على الخادم ولا يُعرض مرة أخرى لأي شخص.</p>
          <div className="flex gap-2">
            <button disabled={busy || !f.api_url || !f.instance} onClick={onSave} className="rounded-[12px] bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">حفظ</button>
            <button disabled={busy || !saved} onClick={onQr} className="rounded-[12px] border px-4 py-2 text-sm font-bold disabled:opacity-50">إظهار رمز QR</button>
          </div>
          {msg && <p className="rounded-[12px] bg-muted p-3 text-sm">{msg}</p>}
          <div className="grid aspect-square max-w-60 place-items-center rounded-[18px] border-2 border-dashed text-center text-sm text-muted-foreground">
            {qr ? <img src={qr} alt="رمز QR لربط واتساب" className="size-full rounded-[16px] object-contain p-2" /> : <span><QrCode className="mx-auto mb-2 size-12" />سيظهر رمز QR هنا</span>}
          </div>
        </section>
        <section className="space-y-3 rounded-[18px] border bg-card p-5">
          <h2 className="font-bold">الرسائل التلقائية المخطط لها</h2>
          <ul className="space-y-2 text-sm">{EVENTS.map((e) => <li key={e} className="flex items-center justify-between rounded-[12px] border p-3">{e}<span className="text-xs text-muted-foreground">غير مفعّل</span></li>)}</ul>
          <p className="text-xs text-muted-foreground">الإرسال التلقائي يُفعَّل بعد نجاح الربط، مع حد يومي لحماية الرقم من الحظر.</p>
        </section>
      </div>
    </AdminShell>
  );
}

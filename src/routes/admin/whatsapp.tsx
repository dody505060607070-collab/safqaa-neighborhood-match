import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, MessageCircle, QrCode, Unplug } from "lucide-react";
import { AdminShell } from "@/components/safqa/admin";
import { seo } from "@/lib/seo";
import { disconnectWhatsapp, fetchWhatsappQr, getWhatsappStatus } from "@/lib/whatsapp.functions";

export const Route = createFileRoute("/admin/whatsapp")({ head: () => seo("ربط واتساب", "ربط رقم واتساب بمسح رمز QR."), component: WhatsApp });

type St = Awaited<ReturnType<typeof getWhatsappStatus>>;

function WhatsApp() {
  const status = useServerFn(getWhatsappStatus), getQr = useServerFn(fetchWhatsappQr), logout = useServerFn(disconnectWhatsapp);
  const [st, setSt] = useState<St | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => status().then((s) => { setSt(s); if (s.connected) setQr(null); }).catch((e) => setMsg(e?.message ?? "تعذّر التحقق"));

  useEffect(() => { refresh(); }, []);
  useEffect(() => { if (!qr) return; const t = setInterval(refresh, 4000); return () => clearInterval(t); }, [qr]);

  const run = async (fn: () => Promise<void>) => { setBusy(true); setMsg(null); try { await fn(); } catch (e: any) { setMsg(e?.message ?? "حدث خطأ"); } finally { setBusy(false); } };
  const onQr = () => run(async () => { const r = await getQr(); setQr(r.qr); setMsg(r.error ?? "افتح واتساب ← الأجهزة المرتبطة ← ربط جهاز، وامسح الرمز."); });
  const onLogout = () => { if (confirm("فصل الرقم الحالي؟")) run(async () => { await logout(); await refresh(); setMsg("تم فصل الرقم. يمكنك ربط رقم جديد."); }); };

  return (
    <AdminShell title="واتساب">
      <section className="mx-auto max-w-md space-y-4 rounded-[18px] border bg-card p-6 text-center">
        <MessageCircle className="mx-auto size-10 text-success" />
        {!st ? <p className="text-sm text-muted-foreground">جارٍ التحقق…</p>
          : !st.configured ? <p className="text-sm text-muted-foreground">خادم واتساب غير مفعّل بعد.</p>
          : st.connected ? (
            <>
              <p className="flex items-center justify-center gap-2 font-bold text-success"><CheckCircle2 className="size-5" />مربوط</p>
              <p dir="ltr" className="text-lg font-bold">{st.number ? `+${st.number}` : "—"}</p>
              <p className="text-xs text-muted-foreground">رموز الدخول والإشعارات تُرسل من هذا الرقم.</p>
              <button disabled={busy} onClick={onLogout} className="mx-auto flex items-center gap-2 rounded-[12px] border border-destructive px-4 py-2 text-sm font-bold text-destructive disabled:opacity-50"><Unplug className="size-4" />فصل الرقم</button>
            </>
          ) : (
            <>
              <p className="font-bold">غير مربوط</p>
              <div className="mx-auto grid aspect-square w-60 place-items-center rounded-[18px] border-2 border-dashed text-sm text-muted-foreground">
                {qr ? <img src={qr} alt="رمز QR لربط واتساب" className="size-full rounded-[16px] object-contain p-2" /> : <span><QrCode className="mx-auto mb-2 size-12" />سيظهر رمز QR هنا</span>}
              </div>
              <button disabled={busy} onClick={onQr} className="rounded-[12px] bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">إظهار رمز QR</button>
            </>
          )}
        {(msg || st?.error) && <p className="rounded-[12px] bg-muted p-3 text-sm">{msg ?? st?.error}</p>}
      </section>
    </AdminShell>
  );
}

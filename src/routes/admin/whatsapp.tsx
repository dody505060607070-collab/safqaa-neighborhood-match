import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, MessageCircle, QrCode, Unplug } from "lucide-react";
import { AdminShell } from "@/components/safqa/admin";
import { seo } from "@/lib/seo";
import { disconnectWhatsapp, fetchWhatsappQr, getWhatsappStatus } from "@/lib/whatsapp.functions";
import { Btn } from '@/components/safqa/ui';
import { useT } from '@/lib/prefs';

export const Route = createFileRoute("/admin/whatsapp")({ head: () => seo("ربط واتساب", "ربط رقم واتساب بمسح رمز QR."), component: WhatsApp });

type St = Awaited<ReturnType<typeof getWhatsappStatus>>;

function WhatsApp() {
  const t = useT();
  const status = useServerFn(getWhatsappStatus), getQr = useServerFn(fetchWhatsappQr), logout = useServerFn(disconnectWhatsapp);
  const [st, setSt] = useState<St | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const refresh = () => status().then((s) => { setSt(s); if (s.connected) setQr(null); }).catch((e) => setMsg(e?.message ?? "تعذّر التحقق"));

  useEffect(() => { refresh(); }, []);
  useEffect(() => {
    if (!qr) return;
    const statusTimer = setInterval(refresh, 4000);
    // Pairing codes expire quickly; replace the visible code before it becomes stale.
    const qrTimer = setInterval(() => { void getQr().then((r) => { if (r.qr) setQr(r.qr); }).catch(() => undefined); }, 20000);
    return () => { clearInterval(statusTimer); clearInterval(qrTimer); };
  }, [qr]);

  const run = async (fn: () => Promise<void>) => { setBusy(true); setMsg(null); try { await fn(); } catch (e: any) { setMsg(e?.message ?? "حدث خطأ"); } finally { setBusy(false); } };
  const onQr = () => run(async () => { const r = await getQr(); setQr(r.qr); setMsg(r.error ?? "افتح واتساب ← الأجهزة المرتبطة ← ربط جهاز، وامسح الرمز."); });
  const onLogout = () => { if (confirm(t('فصل الرقم الحالي؟'))) run(async () => { await logout(); await refresh(); setMsg(t('تم فصل الرقم. يمكنك ربط رقم جديد.')); }); };

  return (
    <AdminShell title="واتساب">
      <section className="mx-auto max-w-md space-y-4 border-y py-6 text-center">
        <MessageCircle className="mx-auto size-10 text-success" />
        {!st ? <p className="text-sm text-muted-foreground">جارٍ التحقق…</p>
          : !st.configured ? <p className="text-sm text-muted-foreground">خادم واتساب غير مفعّل بعد.</p>
          : st.connected ? (
            <>
              <p className="flex items-center justify-center gap-2 font-bold text-success"><CheckCircle2 className="size-5" />مربوط</p>
              <p dir="ltr" className="text-lg font-bold">{st.number ? `+${st.number}` : "—"}</p>
              <p className="text-xs text-muted-foreground">رموز الدخول والإشعارات تُرسل من هذا الرقم.</p>
              <Btn variant="danger" loading={busy} onClick={onLogout} className="mx-auto w-auto"><Unplug className="size-4" />فصل الرقم</Btn>
            </>
          ) : (
            <>
              <p className="font-bold">غير مربوط</p>
              <div className="mx-auto grid aspect-square w-60 place-items-center rounded-[26px] border-2 border-dashed text-sm text-muted-foreground">
                {qr ? <img src={qr} alt="رمز QR لربط واتساب" className="size-full rounded-[24px] object-contain p-2" /> : <span><QrCode className="mx-auto mb-2 size-12" />سيظهر رمز QR هنا</span>}
              </div>
              <Btn loading={busy} onClick={onQr} className="w-auto"><QrCode className="size-4" />إظهار رمز QR</Btn>
            </>
          )}
        {(msg || st?.error) && <p className="rounded-[22px] bg-muted p-3 text-sm">{msg ?? st?.error}</p>}
      </section>
    </AdminShell>
  );
}

import { phoneDisplay } from "@/lib/phone";
import { cloudSignOut } from "@/lib/cloud";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, Building2, ChevronLeft, FileText, HelpCircle, Info, LayoutDashboard, LifeBuoy, LogOut, Pencil, Shield } from "lucide-react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, BottomNav, Card, Initials, MobileFrame, PageHead, Row } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";
import { setUiPrefs, useT, useUiPrefs } from "@/lib/prefs";
import { Segmented } from "@/components/safqa/ui";
import { useHidePaidSubscriptions } from "@/lib/native";

export const Route = createFileRoute("/account/")({ head: () => seo("حسابي", "بياناتك وإعداداتك والدعم."), component: () => <RequireAuth><Account /></RequireAuth> });
function Account() {
  const app = useApp();
  const nav = useNavigate();
  const ui = useUiPrefs();
  const t = useT();
  const office = app.role === "office";
  const hidePaid = useHidePaidSubscriptions();
  const items = (office ? [
    ["/account/edit", Pencil, "بياناتي"], ["/office/setup/profile", Building2, "بيانات المكتب"], ["/notifications", Bell, "الإشعارات"], ["/legal", FileText, "الشروط والخصوصية"],
  ] : [
    ...(app.role === "admin" ? [["/admin", LayoutDashboard, "لوحة التحكم"]] : []),
    ["/account/edit", Pencil, "تعديل البيانات"], ["/notifications", Bell, "الإشعارات"], ["/account/privacy", Shield, "الخصوصية والإشعارات"],
    ["/partner", Building2, "سجّل مكتبك العقاري"],
    ["/support", LifeBuoy, "الدعم والمساعدة"], ["/help/faq", HelpCircle, "الأسئلة الشائعة"], ["/about", Info, "من نحن"], ["/legal", FileText, "الشروط والخصوصية"],
  ]) as [string, typeof Pencil, string][];
  const o = app.office;
  const days = o.trialEndsAt ? Math.max(0, Math.ceil((new Date(o.trialEndsAt).getTime() - Date.now()) / 86400000)) : null;
  return (
    <MobileFrame>
      <PageHead title={t("حسابي")} />
      <Body>
        <Card className="flex items-center gap-3"><Initials name={app.name} size={56} /><div><p className="text-lg font-bold">{app.name}</p><p className="ltr text-sm text-muted-foreground">{phoneDisplay(app.phone)}</p></div></Card>
        {office && <Card className="space-y-1">
          <p className="mb-1 flex items-center gap-2 font-bold"><Building2 className="size-5 text-gold" />{t("مكتبي")}</p>
          <Row label="اسم المكتب" value={o.name || "—"} />
          <Row label={o.cr && !o.fal ? "السجل التجاري" : "رخصة فال"} value={<span className="ltr">{(o.cr && !o.fal ? o.cr : o.fal) || "—"}</span>} />
          <Row label="الحالة" value={t(o.status === "approved" ? (o.entitlement === "expired" ? "انتهت المدة" : "مفعّل") : o.status === "pending" ? "قيد المراجعة" : o.status === "needs_info" ? "يحتاج استكمالًا" : o.status === "none" ? "لم يكتمل التسجيل" : "موقوف")} />
          <Row label="المدة تنتهي في" value={o.status === "approved" && o.trialEndsAt ? dateAr(o.trialEndsAt) : "—"} />
          {o.status === "approved" && days !== null && <Row label="الأيام المتبقية" value={days} />}
          <div className="pt-2"><p className="mb-2 text-sm text-muted-foreground">{t("المناطق التي تصلك طلباتها")}</p>
            <div className="flex flex-wrap gap-2">{o.coverage.length ? o.coverage.map((c) => <span key={c.city} className="rounded-full border border-gold/40 px-4 py-1.5 text-sm">{c.city}</span>) : <span className="text-sm text-muted-foreground">—</span>}</div>
            <p className="mt-2 text-xs text-muted-foreground">{t(hidePaid ? "لإدارة اشتراكك تواصل مع فريق صفقة" : "لتعديل المدة أو المناطق تواصل مع صفقة من مركز المساعدة.")}</p></div>
        </Card>}
        <div className="divide-y rounded-[26px] border bg-card">{items.map(([to, I, l]) => (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          <Link key={to} to={to as any} className="flex min-h-14 items-center gap-3 px-4"><I className="size-5 text-gold" /><span className="flex-1">{t(l)}</span><ChevronLeft className="size-5 text-muted-foreground ltr:rotate-180" /></Link>))}</div>
        <div className="space-y-3 rounded-[26px] border bg-card p-5">
          <p className="font-bold">{t("الإعدادات")}</p>
          <p className="text-sm text-muted-foreground">{t("اللغة")}</p>
          <div data-no-translate><Segmented value={ui.lang} onChange={(v) => setUiPrefs({ lang: v })} options={[{ id: "ar", label: "العربية" }, { id: "en", label: "English" }, { id: "ur", label: "اردو" }]} /></div>
          <p className="text-sm text-muted-foreground">{t("المظهر")}</p>
          <Segmented value={ui.theme} onChange={(v) => setUiPrefs({ theme: v })} options={[{ id: "light", label: t("نهاري") }, { id: "dark", label: t("ليلي") }]} />
        </div>
        {app.cloudUser && <p className="text-center text-xs text-muted-foreground">{t("معرّف حسابك")}: <span data-no-translate className="ltr select-all">{app.cloudUser}</span></p>}
        <button onClick={async () => { await cloudSignOut(); setState(() => ({ verified: false, phone: null, role: null, cloudUser: null })); nav({ to: "/welcome" }); }} className="flex min-h-14 w-full items-center gap-3 rounded-full border bg-card px-5 text-destructive"><LogOut className="size-5" />{t("تسجيل الخروج")}</button>
        <p className="text-center text-xs text-muted-foreground">صفقة SAFQA • الإصدار 1.0.0</p>
      </Body>
      <BottomNav kind={app.role === "office" ? "office" : "client"} />
    </MobileFrame>
  );
}

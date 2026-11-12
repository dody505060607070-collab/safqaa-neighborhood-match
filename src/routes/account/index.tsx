import { cloudSignOut } from "@/lib/cloud";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bell, Building2, ChevronLeft, FileText, HelpCircle, Info, LifeBuoy, LogOut, Pencil, Shield } from "lucide-react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, BottomNav, Card, Initials, MobileFrame, PageHead } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/account/")({ head: () => seo("حسابي", "بياناتك وإعداداتك والدعم."), component: () => <RequireAuth><Account /></RequireAuth> });
function Account() {
  const app = useApp();
  const nav = useNavigate();
  const items = [
    ["/account/edit", Pencil, "تعديل البيانات"], ["/notifications", Bell, "الإشعارات"], ["/account/privacy", Shield, "الخصوصية والإشعارات"],
    ...(app.role === "office" ? [["/office/home", Building2, "لوحة المكتب"]] : [["/partner", Building2, "سجّل مكتبك العقاري"]]),
    ["/support", LifeBuoy, "الدعم والمساعدة"], ["/help/faq", HelpCircle, "الأسئلة الشائعة"], ["/about", Info, "من نحن"], ["/legal", FileText, "الشروط والخصوصية"],
  ] as [string, typeof Pencil, string][];
  return (
    <MobileFrame>
      <PageHead title="حسابي" />
      <Body>
        <Card className="flex items-center gap-3"><Initials name={app.name} size={56} /><div><p className="text-lg font-bold">{app.name}</p><p className="ltr text-sm text-muted-foreground">+966 {app.phone}</p></div></Card>
        <div className="divide-y rounded-[18px] border bg-card">{items.map(([to, I, l]) => (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          <Link key={to} to={to as any} className="flex min-h-14 items-center gap-3 px-4"><I className="size-5 text-gold" /><span className="flex-1">{l}</span><ChevronLeft className="size-5 text-muted-foreground" /></Link>))}</div>
        {app.cloudUser && <p className="text-center text-xs text-muted-foreground">معرّف حسابك: <span className="ltr select-all">{app.cloudUser}</span></p>}
        <button onClick={async () => { await cloudSignOut(); setState(() => ({ verified: false, phone: null, role: null, cloudUser: null })); nav({ to: "/welcome" }); }} className="flex min-h-14 w-full items-center gap-3 rounded-[18px] border bg-card px-4 text-destructive"><LogOut className="size-5" />تسجيل الخروج</button>
        <p className="text-center text-xs text-muted-foreground">صفقة SAFQA • الإصدار 1.0.0</p>
      </Body>
      <BottomNav kind={app.role === "office" ? "office" : "client"} />
    </MobileFrame>
  );
}

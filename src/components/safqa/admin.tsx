import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, ListTodo, Activity, Eye, MessageCircle, UserCheck, CreditCard, Handshake, Building2, FileText, LayoutDashboard, ShieldAlert, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { RequireAuth } from "./guards";
import { Logo, DemoTag, LinkBtn } from "./ui";
import { useT } from "@/lib/prefs";
import { cn } from "@/lib/utils";

const NAV = [["/admin/tasks", ListTodo, "مهام الإدارة"], ["/admin/insights", Activity, "مركز المتابعة"], ["/admin", LayoutDashboard, "نظرة عامة"], ["/admin/offices/mine", Building2, "مراجعة المكاتب (تجريبي)"], ["/admin/office-accounts", UserCheck, "حسابات المكاتب"], ["/admin/requests", FileText, "الطلبات والتوزيع"], ["/admin/operations", Wallet, "الاشتراكات والبلاغات"], ["/admin/contracts", Handshake, "طلبات التعاقد"], ["/admin/billing", CreditCard, "الباقات والاشتراكات"], ["/admin/preview", Eye, "معاينة الشكل"], ["/admin/whatsapp", MessageCircle, "واتساب"]] as const;
export function AdminShell({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const t = useT();
  return (
    <RequireAuth role="admin">
      <div className="flex min-h-dvh overflow-x-clip bg-background">
        <aside className="hidden w-64 shrink-0 border-e bg-card p-5 md:block">
          <Logo size="sm" /><p className="mb-6 mt-1 text-xs text-muted-foreground">لوحة الإدارة</p>
          <nav className="space-y-1">{NAV.map(([to, I, l]) => { const a = to === "/admin" ? path === to : path.startsWith(to.replace("/mine", "")); return (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            <Link key={to} to={to as any} className={cn("flex h-11 items-center gap-3 rounded-[12px] px-3 text-sm", a ? "bg-gold-soft font-bold text-accent-foreground" : "hover:bg-muted")}><I className="size-5" />{l}</Link>); })}</nav>
          <p className="mt-8 flex items-center gap-1 text-xs text-muted-foreground"><ShieldAlert className="size-4" />كل إجراء يُسجّل في سجل التدقيق</p>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="flex min-h-16 flex-wrap items-center gap-3 border-b bg-card px-4 py-2 md:px-6"><h1 className="min-w-0 flex-1 text-xl font-bold">{title}</h1>{actions}<DemoTag /><LinkBtn to="/account" variant="ghost" className="h-10 w-auto shrink-0 px-2 text-sm"><ArrowRight className="size-4 ltr:rotate-180" />{t("العودة للتطبيق")}</LinkBtn></header>
          <nav className="flex gap-1 overflow-x-auto border-b bg-card px-4 py-2 md:hidden">{NAV.map(([to, , l]) => <Link key={to} to={to as never} className="whitespace-nowrap rounded-full border px-3 py-1.5 text-sm">{l}</Link>)}</nav>
          <main className="space-y-6 p-6">{children}</main>
        </div>
      </div>
    </RequireAuth>
  );
}
export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return <div className="rounded-[18px] border bg-card p-5"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-3xl font-bold">{value}</p>{sub && <p className="text-xs text-muted-foreground">{sub}</p>}</div>;
}

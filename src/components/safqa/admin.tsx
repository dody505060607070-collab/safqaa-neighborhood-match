import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, ListTodo, Activity, Eye, MessageCircle, UserCheck, CreditCard, Handshake, Building2, FileText, LayoutGrid, ShieldAlert, Wallet } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { RequireAuth } from "./guards";
import { Logo, DemoTag, LinkBtn } from "./ui";
import { useT } from "@/lib/prefs";
import { cn } from "@/lib/utils";

const NAV = [["/admin", LayoutGrid, "نظرة عامة"], ["/admin/tasks", ListTodo, "مهام الإدارة"], ["/admin/insights", Activity, "مركز المتابعة"], ["/admin/offices/mine", Building2, "مراجعة المكاتب (تجريبي)"], ["/admin/office-accounts", UserCheck, "حسابات المكاتب"], ["/admin/requests", FileText, "الطلبات والتوزيع"], ["/admin/contracts", Handshake, "طلبات التعاقد"], ["/admin/operations", Wallet, "الاشتراكات والبلاغات"], ["/admin/billing", CreditCard, "الباقات والاشتراكات"], ["/admin/preview", Eye, "معاينة الشكل"], ["/admin/whatsapp", MessageCircle, "واتساب"]] as const;

export function AdminShell({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const t = useT();
  const isActive = (to: string) => (to === "/admin" ? path === to : path.startsWith(to.replace("/mine", "")));
  return (
    <RequireAuth role="admin">
      <div className="admin-bento flex min-h-dvh overflow-x-clip bg-background text-foreground">
        <aside className="hidden w-64 shrink-0 flex-col border-e bg-card px-4 py-6 md:flex">
          <div className="px-2"><Logo size="sm" /><p className="mt-1 text-xs tracking-widest text-muted-foreground">SAFQA</p></div>
          <p className="mx-2 mb-5 mt-5 rounded-[12px] bg-muted px-3 py-2 text-xs text-muted-foreground">إدارة المنصة</p>
          <nav className="space-y-1">{NAV.map(([to, I, l]) => { const a = isActive(to); return (
            <Link key={to} to={to as never} aria-current={a ? "page" : undefined} className={cn("relative flex h-11 items-center gap-3 rounded-[14px] px-3 text-sm transition-colors", a ? "bg-accent font-bold text-accent-foreground after:absolute after:-end-4 after:top-2 after:h-7 after:w-[3px] after:rounded-full after:bg-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}><I className="size-5" />{l}</Link>); })}</nav>
          <div className="relative mt-auto overflow-hidden rounded-[20px] bg-[var(--bento-deep)] p-4 text-primary-foreground">
            <div className="bento-hatch pointer-events-none absolute inset-0 opacity-40" />
            <p className="relative flex items-center gap-1 text-xs opacity-90"><ShieldAlert className="size-4" />كل إجراء يُسجّل في سجل التدقيق</p>
          </div>
        </aside>
        <div className="min-w-0 flex-1">
          <header className="flex min-h-16 flex-wrap items-center gap-3 px-4 pt-4 md:px-8">
            <span className="text-xs text-muted-foreground">الإدارة</span><div className="flex-1" />{actions}<DemoTag />
            <LinkBtn to="/account" variant="ghost" className="h-10 w-auto shrink-0 rounded-full px-3 text-sm"><ArrowRight className="size-4 ltr:rotate-180" />{t("العودة للتطبيق")}</LinkBtn>
          </header>
          <nav className="flex gap-1 overflow-x-auto px-4 py-2 md:hidden">{NAV.map(([to, , l]) => <Link key={to} to={to as never} className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-sm", isActive(to) ? "border-primary bg-accent font-bold text-accent-foreground" : "bg-card")}>{l}</Link>)}</nav>
          <div key={path} className="safqa-page px-4 pb-10 md:px-8">
            <h1 className="mb-1 mt-4 text-[28px] font-bold leading-tight md:text-[30px]">{title}</h1>
            <p className="mb-6 text-sm text-muted-foreground">صفقة / {title}</p>
            <main className="space-y-6">{children}</main>
          </div>
        </div>
      </div>
    </RequireAuth>
  );
}

/** Counts once to the real value (700ms); non-numeric values render as-is. */
function CountUp({ value }: { value: number }) {
  const [n, setN] = useState(value);
  const done = useRef(false);
  useEffect(() => {
    if (done.current || typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(value); return; }
    done.current = true;
    const start = performance.now(); let raf = 0;
    const step = (now: number) => { const p = Math.min(1, (now - start) / 700); setN(Math.round(value * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{n.toLocaleString("en-US")}</>;
}

export function Stat({ label, value, sub, featured }: { label: string; value: ReactNode; sub?: string; featured?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden rounded-[22px] p-5", featured ? "bg-[var(--bento-deep)] text-primary-foreground" : "border bg-card")}>
      {featured && <div className="bento-hatch pointer-events-none absolute -bottom-6 -start-6 h-24 w-40 opacity-50" />}
      <p className={cn("relative text-sm", featured ? "opacity-90" : "text-muted-foreground")}>{label}</p>
      <p className="relative mt-2 text-4xl font-bold">{typeof value === "number" ? <CountUp value={value} /> : value}</p>
      {sub && <p className={cn("relative mt-1 text-xs", featured ? "opacity-80" : "text-muted-foreground")}>{sub}</p>}
    </div>
  );
}

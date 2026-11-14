import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { ArrowRight, ListTodo, Activity, Eye, MessageCircle, Building2, CreditCard, FileText, LayoutGrid, Wallet, SquareCheck, Search, CircleAlert, X, Handshake, ChevronLeft, LifeBuoy, ShieldCheck, Users } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { RequireAuth } from "./guards";
import { Logo, Btn } from "./ui";
import { Attachments } from './attachments';
import { asMatchOffice } from "./office";
import { useT, useTn } from "@/lib/prefs";
import { LanguagePicker } from './language-picker';
import { cn } from "@/lib/utils";
import { visibleInterval } from "@/lib/visibility";
import { OFFICES, purposeLabel, typeLabel, type Req } from "@/lib/data";
import { officeCanReceive } from "@/lib/matching";
import { initials, range } from "@/lib/format";
import { useApp, refreshWork, refreshAdminData } from "@/lib/store";
import { useScrollReveal } from "./motion";
import architecture from '@/assets/office-architecture.webp';
import workday from '@/assets/property-workday.webp';
import { MatchReasons } from './match-reasons';

/** Order, icons and subtitles follow the Bento design pack. */
const NAV = [
  ["/admin", LayoutGrid, "نظرة عامة", "كل ما تحتاجه لإدارة صفقة، في مكان واحد."],
  ["/admin/insights", Activity, "مركز المتابعة", "افهم ما يحدث، ثم اختر خطوتك التالية."],
  ["/admin/clients", Users, "الباحثون عن عقار", "العملاء الذين دخلوا يبحثون عن عقار."],
  ["/admin/requests", FileText, "طلبات العقار", "كل طلب، والمكاتب المناسبة له."],
  ["/admin/office-signups", Building2, "المكاتب العقارية", "كل مكتب سجّل أو طلب التسجيل."],
  ["/admin/offices/mine", SquareCheck, "مراجعة المكاتب", "راجع بيانات المكتب واتخذ القرار بثقة."],
  ["/admin/office-accounts", Building2, "حالة حسابات المكاتب", "اعتماد المكاتب وإيقافها."],
  ["/admin/billing", CreditCard, "الباقات والاشتراكات", "حدد مدة كل مكتب: تجربة مجانية أو اشتراك."],
  ["/admin/contracts", Handshake, "طلبات التعاقد", "طلبات المكاتب الراغبة في التعاقد."],
  ["/admin/operations", Wallet, "الاشتراكات والبلاغات", "حالة الاشتراكات والبلاغات الواردة."],
  ["/admin/tasks", SquareCheck, "الموظفون والمهام", ""],
  ["/admin/workspace", ListTodo, "ساحة المتابعة", ""],
  ["/admin/support", LifeBuoy, "الشكاوى والدعم", "شكاوى المستخدمين وتذاكرهم، والرد عليها."],
  ["/admin/whatsapp", MessageCircle, "واتساب", "اتصال واضح، وتنبيهات تحت سيطرتك."],
  ["/admin/quality", ShieldCheck, "الجودة والتواصل", ""],
  ["/admin/users", Users, "كل الحسابات", "كل من سجّل في صفقة، الأحدث أولًا."],
  ["/admin/catalog", Building2, "خيارات الطلبات", "أنواع العقار والمدن والأحياء."],
  ["/admin/staff", ShieldCheck, "الصلاحيات والأدوار", "أرقام المالكين والمديرين وصلاحياتهم."],
  ["/admin/preview", LayoutGrid, "معاينة الشكل", "شاهد الشاشات كما يراها المستخدم."],
] as const;
void ListTodo; void Eye;
/** Seekers and offices live in separate groups so the dashboard stays easy to scan. */
const NAV_GROUPS = [
  { label: 'الرئيسية', paths: ['/admin', '/admin/insights'] },
  { label: 'العملاء', paths: ['/admin/clients', '/admin/requests'] },
  { label: 'المكاتب العقارية', paths: ['/admin/office-signups', '/admin/offices/mine', '/admin/office-accounts', '/admin/billing', '/admin/contracts', '/admin/operations'] },
  { label: 'الفريق والمهام', paths: ['/admin/tasks', '/admin/workspace'] },
  { label: 'التواصل والدعم', paths: ['/admin/support', '/admin/whatsapp', '/admin/quality'] },
  { label: 'إعدادات المنصة', paths: ['/admin/users', '/admin/catalog', '/admin/staff', '/admin/preview'] },
];

export function AdminShell({ title, subtitle, children, actions }: { title: string; subtitle?: string; children: ReactNode; actions?: ReactNode }) {
  const app = useApp();
  useEffect(() => { if (app.role !== 'admin' || !app.cloudUser) return; const load = () => { void refreshWork().catch(() => {}); void refreshAdminData().catch(() => {}); }; load(); return visibleInterval(load, 30000); }, [app.cloudUser, app.role]);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const motionRef = useScrollReveal(path);
  const t = useT();
  const tn = useTn();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const isActive = (to: string) => (to === "/admin" ? path === to || path === "/admin/" : path.startsWith(to.replace("/mine", "")));
  const hits = q.trim() ? NAV.filter(([, , l]) => t(l).toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()) || l.includes(q.trim())) : [];
  const officeHits=q.trim()?app.adminOffices.filter(o=>[o.name,o.city,o.phone].some(v=>v.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase()))).slice(0,8):[];
  const go = () => {
    const s = q.trim(); if (!s) return;
    if (/^sf-?\d+/i.test(s)) void nav({ to: "/admin/requests", search: { q: s.toUpperCase() } as never });
    else if (officeHits[0]) void nav({to:'/admin/offices/$id',params:{id:officeHits[0].user_id}});
    else if (hits[0]) void nav({ to: hits[0][0] as never });
    else void nav({ to: "/admin/requests", search: { q: s } as never });
    setQ("");
  };
  return (
    <RequireAuth role="admin">
      <div ref={motionRef} className="admin-bento flex min-h-dvh overflow-x-clip bg-background text-foreground">
        <aside className="sticky top-0 hidden h-dvh w-[220px] shrink-0 flex-col bg-card px-3 pb-5 pt-6 md:flex">
          <Link to="/admin" aria-label="صفقة — لوحة التحكم" className="flex justify-center py-1"><Logo size="lg" animate /></Link>
          <p className="mb-3 mt-3 border-y border-gold/25 px-3 py-2 text-center text-xs text-muted-foreground">{t('إدارة المنصة')}</p>
          <nav aria-label={t('التنقل الرئيسي')} className="min-h-0 flex-1 overflow-y-auto pb-4">{NAV_GROUPS.map(group => <section key={group.label} className="admin-nav-group"><h2 className="mb-1 px-3 text-[11px] font-bold text-primary">{t(group.label)}</h2>{NAV.filter(([to]) => group.paths.includes(to)).map(([to, I, l]) => { const a = isActive(to); return (
            <Link key={to} to={to as never} aria-current={a ? "page" : undefined} className={cn("relative flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors duration-200", a ? "bg-accent font-bold text-accent-foreground after:absolute after:-end-1.5 after:top-2 after:h-7 after:w-[3px] after:rounded-full after:bg-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}><I className="size-[18px] shrink-0" strokeWidth={1.6} /><span className="min-w-0">{t(l)}</span></Link>); })}</section>)}</nav>
          <div className="relative mt-auto overflow-hidden rounded-[20px] bg-[var(--bento-deep)] p-4 text-primary-foreground">
            <BentoLines className="absolute inset-x-0 bottom-0 h-20 w-full opacity-50" />
            <LayoutGrid className="relative ms-auto size-5 opacity-80" strokeWidth={1.5} />
            <Link to="/admin/preview" className="relative mt-2 block font-bold">{t('معاينة التصميم')}</Link>
            <p className="relative mt-1 text-[11px] opacity-80">{t('بيانات توضيحية فقط')}</p>
            <Link to="/account" className="relative mt-1 flex items-center gap-1 text-[11px] opacity-90 hover:underline">{t("العودة للتطبيق")} <ArrowRight className="size-3 rotate-180 ltr:rotate-0" /></Link>
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="admin-toolbar flex items-center gap-4 px-4 pt-5 md:px-9">
            <Link to="/admin" aria-label="صفقة — لوحة التحكم" className="md:hidden"><Logo size="sm" variant="signature" /></Link>
            <form onSubmit={(e) => { e.preventDefault(); go(); }} className="relative w-full max-w-[600px]">
              <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('ابحث عن طلب، مكتب، أو صفحة...')} aria-label={t('بحث')} className="h-11 w-full rounded-full bg-card ps-11 pe-4 text-sm outline-none ring-primary/40 placeholder:text-muted-foreground focus:ring-2" />
              {(hits.length > 0 || officeHits.length>0) && <ul className="safqa-tooltip absolute inset-x-0 top-12 z-20 rounded-lg border bg-card p-1 shadow-lg">{officeHits.map(o=><li key={o.user_id}><Link to="/admin/offices/$id" params={{id:o.user_id}} onClick={()=>setQ('')} className="block rounded-lg px-3 py-2 text-sm hover:bg-muted">{o.name} · {o.city}</Link></li>)}{hits.map(([to, , l]) => <li key={to}><Link to={to as never} onClick={() => setQ("")} className="block rounded-lg px-3 py-2 text-sm hover:bg-muted">{t(l)}</Link></li>)}</ul>}
            </form>
            <span className="hidden flex-1 text-center text-xs text-muted-foreground lg:block">{t('الإدارة')}</span><LanguagePicker />
            <div className="ms-auto flex max-w-full flex-wrap items-center gap-3">{tn(actions)}
              <Link to="/admin/insights" aria-label="التنبيهات" className="grid size-9 place-items-center rounded-full text-muted-foreground hover:bg-card"><CircleAlert className="size-[18px]" strokeWidth={1.6} /></Link>
              <Link to="/account" aria-label={t("العودة للتطبيق")} className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground">{initials(app.name)}</Link>
            </div>
          </header>
          <nav aria-label={t('التنقل الرئيسي')} className="flex gap-4 overflow-x-auto px-4 pt-3 md:hidden">{NAV_GROUPS.map(group => <section key={group.label} className="shrink-0"><h2 className="mb-2 text-[11px] font-bold text-primary">{t(group.label)}</h2><div className="flex gap-1">{NAV.filter(([to]) => group.paths.includes(to)).map(([to, , l]) => <Link key={to} to={to as never} aria-current={isActive(to) ? 'page' : undefined} className={cn("whitespace-nowrap rounded-lg px-3 py-1.5 text-sm", isActive(to) ? "bg-accent font-bold text-accent-foreground" : "bg-card text-muted-foreground")}>{t(l)}</Link>)}</div></section>)}</nav>
          <div key={path} className="safqa-page flex flex-1 flex-col px-4 pb-6 md:px-9">
            <div className="mb-8 mt-8 flex items-start gap-4">
              <div className="min-w-0 flex-1"><h1 className="text-[28px] font-bold leading-tight md:text-[30px]">{t(title)}</h1>{subtitle && <p className="mt-3 text-sm text-muted-foreground">{t(subtitle)}</p>}</div>
              <DataBadge />
            </div>
            <main className="flex-1 space-y-5">{tn(children)}</main>
            <footer className="mt-8 flex items-center justify-between gap-4 border-t border-gold/20 pt-5"><Logo size="sm" variant="signature" /><p className="text-xs text-muted-foreground">{t('صفقة')} / {t(title)}</p></footer>
          </div>
        </div>
      </div>
    </RequireAuth>
  );
}

/** Hand-drawn style geometric lines used on the deep green cards. */
function DataBadge() { const app = useApp(); const t = useT(); return <span className="shrink-0 rounded-full bg-accent px-4 py-1.5 text-xs text-accent-foreground">{t(app.cloudUser ? 'متصل' : 'بيانات تجريبية')}</span>; }
export function BentoLines({ className }: { className?: string }) {
  return <svg viewBox="0 0 200 80" preserveAspectRatio="none" className={cn("pointer-events-none", className)} aria-hidden fill="none" stroke="currentColor" strokeWidth=".6">{[0, 6, 12, 18, 24, 30].map((o) => <path key={o} d={`M-10 ${70 - o} C 50 ${40 - o}, 120 ${90 - o}, 210 ${30 - o}`} />)}</svg>;
}
export function Hatch({ className }: { className?: string }) {
  return <svg viewBox="0 0 100 60" className={cn("pointer-events-none", className)} aria-hidden stroke="currentColor" strokeWidth=".8">{Array.from({ length: 14 }, (_, i) => <line key={i} x1={i * 8 - 30} y1="0" x2={i * 8 + 30} y2="60" />)}</svg>;
}

/** Counts once (700ms ease-out) to the real value; respects reduced motion. */
export function CountUp({ value }: { value: number }) {
  const [n, setN] = useState(value);
  const done = useRef(false);
  useEffect(() => {
    if (done.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(value); return; }
    done.current = true;
    const start = performance.now(); let raf = 0;
    const step = (now: number) => { const p = Math.min(1, (now - start) / 700); setN(Math.round(value * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{n.toLocaleString("en-US")}</>;
}

export function Card({ title, icon, action, children, className, deep, visual }: { title?: ReactNode; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; deep?: boolean; visual?: 'architecture' | 'workday' }) {
  const tn = useTn();
  return (
    <section className={cn("admin-panel relative overflow-hidden rounded-lg border p-6", deep ? "bg-bento-deep text-primary-foreground" : "bg-card", className)}>
      {visual && <img src={visual === 'architecture' ? architecture : workday} alt="" loading="lazy" width={1536} height={1024} className="mb-5 aspect-[3/1] w-full rounded-lg object-cover" />}
      {(title || icon || action) && <div className="relative mb-4 flex items-start gap-3"><h2 className="min-w-0 flex-1 text-lg font-bold">{tn(title)}</h2>{tn(action)}{icon && <span className={cn("[&_svg]:size-[18px]", deep ? "opacity-90" : "text-primary")}>{icon}</span>}</div>}
      <div className="relative">{tn(children)}</div>
    </section>
  );
}

export function Stat({ label, value, sub, featured, to }: { label: string; value: ReactNode; sub?: string; featured?: boolean; to?: string }) {
  const t = useT();
  const I = /مكاتب|المكاتب/.test(label) ? Building2 : /عروض|العروض/.test(label) ? Handshake : /مراجعة/.test(label) ? ShieldCheck : FileText;
  const body = (
    <>
      {featured && <Hatch className="absolute bottom-0 start-0 h-20 w-28 text-primary-foreground/40" />}
      <div className="relative mb-4 flex items-center justify-between"><span className={cn('grid size-10 place-items-center rounded-lg', featured ? 'bg-primary-foreground/15' : 'bg-accent text-primary')}><I className="size-5" strokeWidth={1.5} /></span>{to && <ChevronLeft className="size-4 ltr:rotate-180" />}</div>
      <div className="relative flex items-start justify-between"><p className="text-[15px]">{t(label)}</p></div>
      <p className="relative mt-2 text-[34px] font-bold leading-none">{typeof value === "number" ? <CountUp value={value} /> : value}</p>
      {sub && <p className={cn("relative mt-4 text-[11px]", featured ? "opacity-85" : "text-muted-foreground")}>{t(sub)}</p>}
    </>
  );
  const cls = cn("admin-stat relative block overflow-hidden p-5", featured ? "bg-bento-deep text-primary-foreground" : "bg-card admin-stat-tinted");
  return to ? <Link to={to as never} data-interactive className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function Pill({ children, muted }: { children: ReactNode; muted?: boolean }) {
  const tn = useTn();
  return <span className={cn("inline-block rounded-full px-5 py-1 text-xs", muted ? "bg-muted text-muted-foreground" : "bg-accent text-accent-foreground")}>{tn(children)}</span>;
}

const DEMO_COVER = { aldiyar: "بريدة", almaskan: "بريدة", alofoq: "بريدة" } as Record<string, string>;
/** Offices that would receive a request, mirroring the server's office_can_receive rule. */
export function useMatchedOffices() {
  const app = useApp();
  const offices = [
    ...OFFICES.map((o) => ({ name: o.name + ' · بيانات تجريبية', short: o.name.replace("مكتب ", "").replace(" العقاري", "") + ' (تجريبي)', m: { status: "approved" as const, entitlement: "active" as const, coverage: [{ city: DEMO_COVER[o.id] ?? '', districts: "all" as const }], types: ["apartment" as const, "villa" as const], purposes: ["rent" as const, "buy" as const] } })),
    ...(app.office.status !== "none" ? [{ name: app.office.name + " (حسابك)", short: app.office.name, m: asMatchOffice(app.office) }] : []),
  ];
  return (r: Req) => r.status !== "active" ? [] : r.demo ? offices.filter((o) => officeCanReceive(o.m, { ...r, districts: r.districts.includes("كل الأحياء") ? "all" : r.districts })) : app.adminMatches.filter(x => x.request_id === r.id).flatMap(x => { const o = app.adminOffices.find(o => o.user_id === x.office_id); return o ? [{ name: o.name, short: o.name, m: asMatchOffice(app.office) }] : []; });
}
export const offersLabel = (n: number) => (n === 1 ? "عرض واحد" : n === 2 ? "عرضان" : `${n} عروض`);
export const statusLabel = (s: Req["status"]) => (s === "active" ? "نشط" : s === "closed" ? "مغلق" : s === "expired" ? "منتهي" : "مسودة");

/** Side panel for a request: slides in (420ms), dims the page, traps and restores focus. */
export function RequestDrawer({ req, onClose }: { req: Req | null; onClose: () => void }) {
  const tn = useTn();
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<Req | null>(null);
  const app = useApp();
  const match = useMatchedOffices();
  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (req) { setShown(req); opener.current = document.activeElement; if (!d.open) d.showModal(); requestAnimationFrame(() => setOpen(true)); }
    else if (d.open) { setOpen(false); const delay = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420; const t = setTimeout(() => { d.close(); (opener.current as HTMLElement | null)?.focus?.(); }, delay); return () => clearTimeout(t); }
    return undefined;
  }, [req]);
  const r = shown;
  const offers = r ? app.offers.filter((o) => o.requestId === r.id).length : 0;
  const matched = r ? match(r) : [];
  const rows: [string, ReactNode][] = r ? [["نوع الطلب", <b key="t">{typeLabel(r.type)} {purposeLabel(r.purpose)}</b>], ["الموقع", `${r.city} • ${r.districts.join(" و")}`], [r.period === "yearly" ? "الميزانية السنوية" : "الميزانية", range(r.min, r.max, r.period)], ["المكاتب المطابقة", r.status !== "active" ? "مغلق — لا توزيع" : matched.length ? matched.map((m) => m.short).join("، ") : "لا يوجد مكتب مطابق حاليًا"], ["العروض المستلمة", offersLabel(offers)]] : [];
  if (r) rows.push(['التصنيف', r.category || '—'], ['المنطقة', r.region], ['المساحة', r.areaMin || r.areaMax ? `${r.areaMin} – ${r.areaMax} م²` : '—'], ['تاريخ الطلب', new Date(r.createdAt).toLocaleString()], ['المرفقات', <Attachments key="files" paths={r.attachments} />]);
  return tn(
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }} aria-labelledby="req-drawer-title"
      className={cn("admin-bento m-0 h-dvh max-h-none w-full max-w-[430px] bg-transparent p-0 backdrop:bg-foreground/0 backdrop:transition-colors backdrop:duration-200", open && "backdrop:bg-foreground/30")} style={{ marginInlineStart: "auto" }}>
      <div className={cn("flex h-full flex-col bg-card p-7 text-foreground transition-transform duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none", open ? "translate-x-0" : "ltr:translate-x-full rtl:-translate-x-full")}>
        <div className="flex items-start justify-between"><h2 id="req-drawer-title" className="text-2xl font-bold">تفاصيل الطلب</h2><Btn variant="ghost" autoFocus onClick={onClose} aria-label="إغلاق" className="size-9 p-0"><X className="size-5" /></Btn></div>
        {r && <>
          <div className="mt-8 flex items-center justify-between"><span className="ltr text-lg font-bold text-primary">{r.id}</span><Pill muted={r.status !== "active"}>{statusLabel(r.status)}</Pill></div>
          <div className="mt-6 flex-1 overflow-y-auto"><dl>{rows.map(([k, v]) => <div key={k} className="border-b py-5"><dt className="text-xs text-muted-foreground">{k}</dt><dd className="mt-3 text-lg">{v}</dd></div>)}</dl><MatchReasons id={r.id} demo={!!r.demo}/></div>
          <div className="mt-6 rounded-[18px] bg-accent p-5"><p className="font-bold">لماذا وصل الطلب لهذه المكاتب؟</p><p className="mt-3 text-xs text-accent-foreground">{r.status !== "active" ? "الطلب مغلق، فلا يُوزَّع على أي مكتب." : "اعتماد المكتب + نطاق مطابق + استحقاق سارٍ + نوع وغرض مطابقان"}</p></div>
          <Link to="/admin/requests" search={{ q: r.id } as never} onClick={onClose} className="mt-6 grid h-11 place-items-center rounded-full bg-primary font-bold text-primary-foreground">عرض الطلب</Link>
        </>}
      </div>
    </dialog>
  );
}

export function Initials({ name, tone = 0 }: { name: string; tone?: number }) {
  const bg = ["bg-accent text-accent-foreground", "bg-muted text-foreground", "bg-success-soft text-success"][tone % 3];
  return <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-[11px] font-bold", bg)}>{initials(name)}</span>;
}

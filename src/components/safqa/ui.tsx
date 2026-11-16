import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Bell, Check, FileText, Home, LifeBuoy, MessageCircle, Moon, Sun, User, X, Loader2, Inbox, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { toSaudiE164 } from "@/lib/phone";
import { cn } from "@/lib/utils";
import { useScrollReveal, Words } from "./motion";
import { initials } from "@/lib/format";
import logoHd from "@/assets/safqa-logo-hd.webp";
import backdropVilla from "@/assets/backdrop-villa.webp";
import backdropTower from "@/assets/backdrop-tower.webp";
import backdropInterior from "@/assets/backdrop-interior.webp";
import backdropResthouse from "@/assets/backdrop-resthouse.webp";
import backdropFarm from "@/assets/backdrop-farm.webp";
import { useState, useRef } from "react";
import { setUiPrefs, useT, useTn, useUiPrefs, translate } from "@/lib/prefs";
import { useNotifications } from "@/lib/notifications";
import { markHydrated } from "@/lib/dom-translate";
import { LanguagePicker } from './language-picker';
import { clearScreenDir, peekScreenDir, setScreenDir, useTabSwipe } from "./screen-motion";
import { NamePrompt } from "./name-prompt";

/** The original logo at double resolution with a transparent background, so it stays sharp on any screen and photo. */
export function Logo({ size = "md", animate, boxed, variant = "full", className }: { size?: "sm" | "header" | "md" | "lg"; tone?: "gold" | "light"; animate?: boolean; boxed?: boolean; variant?: "full" | "mark" | "signature"; className?: string }) {
  // "signature" used to clip the mark and add typed text; the full original reads better.
  const v = variant === "signature" ? "full" : variant;
  return <span className={cn("safqa-logo shrink-0", `safqa-logo-${size}`, `safqa-logo-${v}`, boxed && "safqa-logo-boxed", animate && "anim-logo-build logo-shine", className)}>
    <img src={logoHd} alt="صفقة SAFQA" width={1090} height={1090} decoding="async" className="safqa-logo-image" />
  </span>;
}

/** Five premium night photos sit behind the app screens; each section keeps its own. */
const BACKDROPS = [backdropVilla, backdropTower, backdropInterior, backdropResthouse, backdropFarm];
const BACKDROP_BY_SECTION: Record<string, number> = { welcome: 0, "choose-role": 0, auth: 0, account: 0, about: 0, home: 2, requests: 3, offers: 1, offices: 1, office: 1, messages: 2, notifications: 4, support: 4, help: 4, legal: 4, partner: 2, contract: 2 };
export function backdropFor(pathname: string) {
  const section = pathname.split("/")[1] ?? "";
  const i = BACKDROP_BY_SECTION[section] ?? [...section].reduce((n, c) => n + c.charCodeAt(0), 0) % BACKDROPS.length;
  return BACKDROPS[i]!;
}
function Backdrop({ pathname }: { pathname: string }) {
  return <div aria-hidden className="safqa-backdrop">
    <img src={backdropFor(pathname)} alt="" width={720} height={1271} decoding="async" fetchPriority="low" />
  </div>;
}

export function MobileFrame({ children, dark, backdrop = true }: { children: ReactNode; dark?: boolean; backdrop?: boolean }) {
  const tn = useTn();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const ref = useScrollReveal(pathname);
  // Which side the screen slides in from: matches the tab you came from (swipe or tap).
  const [enter] = useState(() => { const d = peekScreenDir(); return d > 0 ? "next" : d < 0 ? "prev" : "up"; });
  useEffect(() => { markHydrated(); clearScreenDir(); }, []);
  return (
    <div ref={ref} className={cn("safqa-app min-h-dvh w-full overflow-x-clip", dark ? "bg-ink" : "bg-background md:bg-secondary")}>
      {/* Phone layout unchanged; tablet/desktop get a wider, centered app panel. */}
      <div data-enter={enter} className={cn("safqa-screen relative isolate mx-auto flex min-h-dvh w-full max-w-[480px] flex-col md:max-w-[760px] md:shadow-xl lg:max-w-[920px] md:text-[17px]", dark ? "bg-ink text-ink-foreground" : "bg-background")}>{backdrop && <Backdrop pathname={pathname} />}{tn(children)}<NamePrompt /></div>
    </div>
  );
}

export function BackButton({ to }: { to?: string }) {
  const router = useRouter();
  return (
    <button aria-label={useT()("رجوع")} onClick={() => (to ? router.navigate({ to }) : router.history.canGoBack() ? router.history.back() : router.navigate({ to: "/home" }))} className="grid size-12 place-items-center rounded-full hover:bg-muted">
      <ArrowRight className="size-6 ltr:rotate-180" />
    </button>
  );
}
export function TopBar({ title, back = true, backTo, actions }: { title?: string; back?: boolean; backTo?: string; actions?: ReactNode }) {
  const t = useT();
  return (
    <header className="safqa-topbar safqa-glass-bar sticky top-0 z-20 flex min-h-20 items-center gap-1 rounded-b-[28px] border-b border-gold/20 px-3">
      {back ? <BackButton {...(backTo ? { to: backTo } : {})} /> : <div className="w-2" />}
      <h1 className="min-w-0 flex-1 text-lg font-semibold">{title && t(title)}</h1>
      {actions}
      <LanguagePicker />
      {!actions && <Logo size="sm" variant={title ? "mark" : "signature"} />}
    </header>
  );
}
export function PageHead({ title, sub, language = true }: { title: string; sub?: string; language?: boolean }) {
  const t = useT();
  return (
    <div className="px-6 pb-4 pt-2 text-center">
      {language && <div className="safqa-pagehead-lang flex justify-end"><LanguagePicker /></div>}
      <div className="safqa-pagehead-logo anim-fade-up flex justify-center"><Logo size="md" /></div>
      <h1 className="mt-3 text-[28px] font-bold leading-tight"><Words key={t(title)} text={t(title)} delay={120} /></h1>
      {sub && <p className="mt-1 text-sm text-muted-foreground anim-fade-up [animation-delay:350ms]">{t(sub)}</p>}
    </div>
  );
}
export function Body({ children, className }: { children: ReactNode; className?: string }) {
  const tn = useTn();
  return <main className={cn("flex-1 space-y-4 px-6 pb-6", className)}>{tn(children)}</main>;
}
export function Footer({ children }: { children: ReactNode }) {
  const tn = useTn();
  return <div className="safqa-glass-bar sticky bottom-0 z-10 space-y-2 rounded-t-[28px] border-t border-gold/20 px-6 pt-3 safe-bottom">{tn(children)}</div>;
}

type BtnVariant = "primary" | "outline" | "ghost" | "danger" | "soft";
export function Btn({ variant = "primary", loading, className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; loading?: boolean }) {
  const tn = useTn();
  const { lang } = useUiPrefs();
  return (
    <button
      {...p}
      aria-label={p['aria-label'] && translate(p['aria-label'], lang)}
      title={p.title && translate(p.title, lang)}
      disabled={p.disabled || loading}
      data-flow={variant === "primary" || variant === "outline" || variant === "soft" ? variant : undefined}
      data-arrow={(variant === "primary" || variant === "outline") && !/\bp-0\b|\bsize-/.test(className ?? "") ? "" : undefined}
      className={cn(
        "flow-btn press inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-base font-semibold transition disabled:opacity-50",
        variant === "primary" && "bg-primary text-primary-foreground shadow-sm hover:brightness-110",
        variant === "outline" && "border border-foreground/25 bg-card hover:bg-muted",
        variant === "ghost" && "text-primary hover:bg-accent",
        variant === "danger" && "bg-destructive text-destructive-foreground",
        variant === "soft" && "bg-accent text-accent-foreground",
        className,
      )}
    >
      {loading && <Loader2 className="size-5 animate-spin" />}
      <span className="flow-label">{Array.isArray(children) ? children.map((c, i) => <span key={i} className="contents">{tn(c)}</span>) : tn(children)}</span>
    </button>
  );
}
export function LinkBtn({ to, params, variant = "primary", children, className }: { to: string; params?: Record<string, string>; variant?: BtnVariant; children: ReactNode; className?: string }) {
  const tn = useTn();
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Link to={to as any} params={params as any} data-flow={variant === "ghost" ? undefined : variant} data-arrow={variant === "primary" || variant === "outline" ? "" : undefined} className={cn("flow-btn press inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-full px-5 text-base font-semibold transition",
      variant === "primary" && "bg-primary text-primary-foreground hover:brightness-110",
      variant === "outline" && "border border-foreground/25 bg-card hover:bg-muted",
      variant === "ghost" && "text-primary hover:bg-accent",
      variant === "soft" && "bg-accent text-accent-foreground", className)}><span className="flow-label">{Array.isArray(children) ? children.map((c, i) => <span key={i} className="contents">{tn(c)}</span>) : tn(children)}</span></Link>
  );
}

export function Card({ children, className, ...p }: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  const tn = useTn();
  return <div {...p} className={cn("safqa-surface rounded-[26px] border bg-card p-4", className)}>{tn(children)}</div>;
}
export function Chip({ active, onClick, children, icon: Icon }: { active?: boolean; onClick?: () => void; children: ReactNode; icon?: LucideIcon }) {
  const tn = useTn();
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={cn("press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition",
        active ? "border-gold bg-gold-soft text-accent-foreground" : "bg-card hover:bg-muted")}>
      {active ? <Check className="size-4" /> : Icon ? <Icon className="size-4" /> : null}
      {tn(children)}
    </button>
  );
}
export function Choice({ active, onClick, title, desc, icon: Icon, art }: { active: boolean; onClick: () => void; title: string; desc?: string; icon?: LucideIcon; art?: ReactNode }) {
  const t = useT();
  return (
    <button type="button" role="radio" aria-checked={active} onClick={onClick}
      className={cn("flex w-full items-center gap-3 rounded-[26px] border bg-card p-4 text-start transition", active && "border-gold bg-gold-soft/60 ring-1 ring-gold")}>
      <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border-2", active ? "border-primary" : "border-muted-foreground/40")}>{active && <span className="size-3 rounded-full bg-primary" />}</span>
      <span className="flex-1"><span className="block font-semibold">{t(title)}</span>{desc && <span className="mt-0.5 block text-sm text-muted-foreground">{t(desc)}</span>}</span>
      {art ?? (Icon && <Icon className="size-8 text-foreground/80" strokeWidth={1.4} />)}
    </button>
  );
}
export function Field({ label, error, hint, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string | undefined; hint?: string }) {
  const id = p.id ?? p.name ?? label;
  const t = useT();
  const [touched, setTouched] = useState(false);
  const v = String(p.value ?? "").trim();
  const auto = !touched || !v ? undefined
    : p.type === "email" && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) ? "صيغة البريد الإلكتروني غير صحيحة"
    : p.type === "tel" && !toSaudiE164(v) ? "رقم جوال سعودي غير صحيح (مثال: 05XXXXXXXX)"
    : p.inputMode === "numeric" && !/^[\d٠-٩,.\s]+$/.test(v) ? "أدخل أرقامًا فقط"
    : p.required && v.length < 2 ? "هذه الخانة مطلوبة" : undefined;
  error = error ?? auto;
  return (
    <label htmlFor={id} className="block space-y-1.5">
      <span className="text-sm font-medium">{t(label)}</span>
      <input id={id} {...p} placeholder={p.placeholder && t(p.placeholder)} onBlur={(e) => { setTouched(true); p.onBlur?.(e); }} aria-invalid={!!error} className={cn("h-12 w-full rounded-full border bg-card px-5 text-base outline-none focus:border-gold", error && "border-destructive", p.className)} />
      {error ? <span className="block text-sm text-destructive">{t(error)}</span> : hint ? <span className="block text-xs text-muted-foreground">{t(hint)}</span> : null}
    </label>
  );
}
export function TextArea({ label, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const t = useT();
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium">{t(label)}</span>
      <textarea {...p} placeholder={p.placeholder && t(p.placeholder)} className="min-h-28 w-full rounded-[22px] border bg-card p-4 text-base outline-none focus:border-gold" />
    </label>
  );
}
export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { id: T; label: string }[] }) {
  const t = useT();
  return (
    <div role="tablist" className="flex rounded-full border bg-card p-1">
      {options.map((o) => (
        <button key={o.id} role="tab" aria-selected={value === o.id} onClick={() => onChange(o.id)}
          className={cn("h-10 flex-1 rounded-full font-semibold transition-all duration-300", options.length > 3 ? "text-[11px]" : "text-sm", value === o.id ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{t(o.label)}</button>
      ))}
    </div>
  );
}
type Tone = "success" | "danger" | "gold" | "muted";
export function Pill({ tone = "muted", children, icon: Icon }: { tone?: Tone; children: ReactNode; icon?: LucideIcon }) {
  const tn = useTn();
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
      tone === "success" && "bg-success-soft text-success", tone === "danger" && "bg-destructive-soft text-destructive",
      tone === "gold" && "bg-gold-soft text-accent-foreground", tone === "muted" && "bg-muted text-muted-foreground")}>
      {Icon ? <Icon className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current" />}{tn(children)}
    </span>
  );
}
export const DemoTag = () => <span className="rounded-md border border-dashed border-gold px-1.5 py-0.5 text-[10px] font-semibold text-accent-foreground">{useT()('بيانات تجريبية')}</span>;
export function Initials({ name, size = 44 }: { name: string; size?: number }) {
  return <span style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-full bg-gold-soft text-sm font-bold text-accent-foreground">{initials(name)}</span>;
}
export function IconTile({ icon: Icon }: { icon: LucideIcon }) {
  return <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gold-soft text-accent-foreground"><Icon className="size-6" strokeWidth={1.5} /></span>;
}
export function Empty({ icon: Icon = Inbox, title, desc, action }: { icon?: LucideIcon; title: string; desc?: string; action?: ReactNode }) {
  const t = useT();
  return (
    <div className="flex flex-col items-center gap-2 rounded-[26px] border border-dashed bg-card px-6 py-10 text-center">
      <Icon className="size-10 text-gold" strokeWidth={1.3} />
      <p className="font-semibold">{t(title)}</p>{desc && <p className="text-sm text-muted-foreground">{t(desc)}</p>}
      {action && <div className="mt-2 w-full max-w-60">{action}</div>}
    </div>
  );
}
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const t = useT(); const tn = useTn();
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 animate-in fade-in" onClick={onClose}>
      <div role="dialog" aria-modal aria-label={t(title)} onClick={(e) => e.stopPropagation()} className="max-h-[90dvh] w-full max-w-[480px] md:max-w-[640px] overflow-y-auto rounded-t-[24px] md:rounded-[24px] md:mb-8 bg-card p-6 safe-bottom animate-in slide-in-from-bottom">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-bold">{t(title)}</h2>
          <button aria-label="إغلاق" onClick={onClose} className="grid size-12 place-items-center rounded-full hover:bg-muted"><X className="size-5" /></button></div>
        {tn(children)}
      </div>
    </div>
  );
}
export function Steps({ step, total = 5 }: { step: number; total?: number }) {
  // Centered: numbered dots joined by short lines, so the step count reads at a glance.
  return (
    <div className="flex justify-center px-6 py-2">
      <div className="inline-flex items-center gap-2" role="img" aria-label={`الخطوة ${step} من ${total}`}>
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className="inline-flex items-center gap-2">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full border text-sm font-semibold transition-all duration-500", i + 1 === step ? "scale-110 border-primary bg-primary text-primary-foreground" : i < step ? "border-gold bg-gold-soft text-accent-foreground" : "bg-card text-muted-foreground")}>{i < step - 1 ? <Check className="size-4" /> : i + 1}</span>
            {i < total - 1 && <span className={cn("h-px w-10 transition-colors duration-500 sm:w-16", i < step - 1 ? "bg-gold" : "bg-border")} />}
          </span>
        ))}
      </div>
    </div>
  );
}
export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const t = useT();
  return <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-lg font-bold">{t(title)}</h2>{action}</div>{children}</section>;
}
export function Row({ label, value }: { label: string; value: ReactNode }) {
  const t = useT();
  return <div className="flex justify-between gap-4 py-2 text-sm"><span className="text-muted-foreground">{t(label)}</span><span className="text-end font-medium">{value}</span></div>;
}
export function Toggle({ checked, onChange, label, desc }: { checked: boolean; onChange: (v: boolean) => void; label: string; desc?: string }) {
  const t = useT();
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-3">
      <span><span className="block font-medium">{t(label)}</span>{desc && <span className="block text-xs text-muted-foreground">{t(desc)}</span>}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className={cn("relative h-7 w-12 shrink-0 rounded-full transition", checked ? "bg-primary" : "bg-border")}>
        <span className={cn("absolute top-0.5 size-6 rounded-full bg-card shadow transition-all", checked ? "start-[22px]" : "start-0.5")} />
      </button>
    </label>
  );
}

const CLIENT_NAV = [
  { to: "/home", label: "الرئيسية", icon: Home, match: ["/home"] },
  { to: "/requests", label: "طلباتي", icon: FileText, match: ["/requests", "/offers"] },
  { to: "/messages", label: "الرسائل", icon: MessageCircle, match: ["/messages"] },
  { to: "/account", label: "حسابي", icon: User, match: ["/account", "/notifications", "/support"] },
];
const OFFICE_NAV = [
  { to: "/office/requests", label: "الطلبات", icon: Inbox, match: ["/office/requests", "/office/home", "/messages"] },
  { to: "/account", label: "حسابي", icon: User, match: ["/account", "/notifications", "/office/setup"] },
  { to: "/support", label: "مركز المساعدة", icon: LifeBuoy, match: ["/support", "/help"] },
];
export function BottomNav({ kind = "client" }: { kind?: "client" | "office" }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const router = useRouter();
  const items = kind === "office" ? OFFICE_NAV : CLIENT_NAV;
  const t = useT();
  const { lang } = useUiPrefs();
  const ref = useRef<HTMLElement>(null);
  const index = items.findIndex((it) => it.match.some((m) => path === m || path.startsWith(m + "/")));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const go = useCallback((target: number) => { const it = items[target]; if (it) void router.navigate({ to: it.to as any }); }, [items, router]);
  useTabSwipe(ref, index, items.length, go);
  return (
    <nav ref={ref} aria-label="التنقل الرئيسي" className="safqa-tabbar sticky bottom-0 z-20 px-4 pt-2 safe-bottom" style={{ ["--count" as string]: items.length, ["--i" as string]: Math.max(index, 0), ["--flip" as string]: lang === "en" ? 1 : -1 }}>
      <div className="safqa-tabbar-inner relative grid rounded-full p-1.5" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
        {index >= 0 && <span aria-hidden className="safqa-tab-indicator" />}
        {items.map((it, i) => {
          const active = i === index;
          return (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            <Link key={it.to} to={it.to as any} aria-current={active ? "page" : undefined} onClick={() => { if (index >= 0 && i !== index) setScreenDir(i > index ? 1 : -1); }}
              className={cn("safqa-tab relative z-10 flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-full text-[11px]", active ? "font-bold text-primary" : "text-muted-foreground")}>
              <it.icon className="safqa-tab-icon size-[22px]" strokeWidth={active ? 2.1 : 1.6} />{t(it.label)}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
export function BellLink() {
  const t = useT();
  const nf = useNotifications();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const items = nf.items.slice(0, 5);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-label={t("الإشعارات")} aria-expanded={open} onClick={() => { setOpen((o) => !o); if (!open) setTimeout(nf.markAllRead, 1500); }} className="relative grid size-12 place-items-center rounded-full hover:bg-muted">
        <Bell className="size-6" />{nf.unread > 0 && <span className="absolute end-1.5 top-1.5 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground ring-2 ring-background">{nf.unread > 9 ? "9+" : nf.unread}</span>}
      </button>
      {open && (
        <div role="menu" className="anim-drop absolute end-0 top-14 z-40 w-[min(340px,calc(100vw-24px))] overflow-hidden rounded-[26px] border bg-popover shadow-xl">
          {items.length === 0 ? <p className="p-5 text-center text-sm text-muted-foreground">{t("لا توجد إشعارات")}</p> : items.map((n, i) => (
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            <Link key={n.id ?? i} role="menuitem" to={n.to as any} params={n.params as any} onClick={() => setOpen(false)} className={cn("flex gap-3 border-b p-3 hover:bg-muted", n.unread && "bg-gold-soft/40")}>
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gold-soft"><n.icon className="size-4 text-accent-foreground" /></span>
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{n.title}</span><span className="block truncate text-xs text-muted-foreground">{n.body}</span></span>
            </Link>))}
          <Link to="/notifications" onClick={() => setOpen(false)} className="block p-3 text-center text-sm font-semibold text-primary hover:bg-muted">{t("عرض كل الإشعارات")}</Link>
        </div>
      )}
    </div>
  );
}

/** Night / day switch (device setting, applies everywhere). */
export function ThemeSwitch() {
  const { theme } = useUiPrefs();
  const t = useT();
  return (
    <div role="radiogroup" aria-label={t("المظهر")} className="flex shrink-0 items-center rounded-full border border-gold/30 bg-card p-1">
      {([["dark", Moon, "ليلي"], ["light", Sun, "نهاري"]] as const).map(([id, Icon, label]) => (
        <button key={id} type="button" role="radio" aria-checked={theme === id} aria-label={t(label)} title={t(label)} onClick={() => setUiPrefs({ theme: id })}
          className={cn("flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors", theme === id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
          <Icon className="size-4" /><span className="hidden sm:inline">{t(label)}</span>
        </button>
      ))}
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Download, Sun, TrendingDown, TrendingUp } from "lucide-react";
import { AdminShell, Stat } from "@/components/safqa/admin";
import { supabase } from "@/integrations/supabase/client";
import { seo } from "@/lib/seo";
import { watchPresence } from "@/lib/track";
import { visibleInterval } from '@/lib/visibility';
import operationsStill from '@/assets/operations-still.webp';
import { Btn } from '@/components/safqa/ui';
import { useT, useUiPrefs, localeFor } from '@/lib/prefs';
import { PeriodComparison } from '@/components/safqa/period-comparison';

export const Route = createFileRoute("/admin/insights")({ head: () => seo("مركز المتابعة", "الأرقام الحية والتقرير اليومي ورحلة المستخدمين."), component: Insights });

type M = { users_total: number; users_today: number; users_yesterday: number; requests_today: number; requests_yesterday: number; requests_week: number; offers_today: number; offers_week: number; requests_with_offer_pct: number; requests_no_offer_24h: number; offices_pending: number; offices_approved: number; subs_ending_7d: number; subs_expired: number; contracts_new: number; opens_today: number; active_15m: number; top_cities: { city: string; n: number }[]; top_exit_pages: { path: string; n: number }[]; top_pages: { path: string; n: number }[]; daily: { d: string; requests: number; offers: number; opens: number }[] };
const PAGE: Record<string, string> = { "/": "شاشة البداية", "/welcome": "الترحيب", "/choose-role": "اختيار الحساب", "/auth/phone": "رقم الجوال", "/auth/account": "تسجيل الدخول", "/home": "الرئيسية", "/requests/new/type": "طلب جديد: النوع", "/requests/new/location": "طلب جديد: الموقع", "/requests/new/specs": "طلب جديد: المواصفات", "/requests/new/details": "طلب جديد: التفاصيل", "/requests/new/review": "طلب جديد: المراجعة", "/messages": "الرسائل", "/account": "حسابي", "/office/home": "لوحة المكتب" };
const pageName = (p: string) => PAGE[p] ?? p;
const delta = (a: number, b: number) => (b === 0 ? (a > 0 ? "جديد" : "—") : `${a >= b ? "+" : ""}${Math.round(((a - b) / b) * 100)}%`);

function csv(rows: Record<string, unknown>[], name: string) {
  if (!rows.length) return;
  const first = rows[0]; if (!first) return;
  const keys = Object.keys(first);
  const body = "\ufeff" + [keys.join(","), ...rows.map((r) => keys.map((k) => JSON.stringify(r[k] ?? "")).join(","))].join("\n");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" })); a.download = name; a.click();
}

function Insights() {
  const t = useT(); const { lang } = useUiPrefs();
  const [m, setM] = useState<M | null>(null);
  const [err, setErr] = useState<string>();
  const [live, setLive] = useState<{ path: string }[]>([]);
  useEffect(() => {
    let alive = true;
    const load = async () => { const { data, error } = await supabase.rpc("admin_metrics"); if (!alive) return; if (error) setErr("تعذّر تحميل الأرقام. تأكد أنك مسجّل كمدير."); else setM(data as unknown as M); };
    void load(); const stopRefresh = visibleInterval(load, 60000);
    const stop = watchPresence((l) => alive && setLive(l));
    return () => { alive = false; stopRefresh(); stop(); };
  }, []);
  if (err) return <AdminShell title="مركز المتابعة"><p className="rounded-[22px] bg-destructive-soft p-4 text-destructive">{err}</p></AdminShell>;
  if (!m) return <AdminShell title="مركز المتابعة"><div className="grid gap-4 sm:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-28" />)}</div></AdminShell>;
  const maxDay = Math.max(1, ...m.daily.map((d) => Math.max(d.requests, d.offers, d.opens)));
  const livePages = Object.entries(live.reduce<Record<string, number>>((a, x) => ({ ...a, [x.path]: (a[x.path] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const wins = [m.requests_with_offer_pct >= 50 && `${m.requests_with_offer_pct}% ${t('من الطلبات وصلها عرض')}`, m.offices_approved > 0 && `${m.offices_approved} ${t('مكتب معتمد نشط')}`, m.requests_today > m.requests_yesterday && t('الطلبات اليوم أعلى من أمس')].filter(Boolean) as string[];
  const losses = [m.requests_no_offer_24h > 0 && `${m.requests_no_offer_24h} ${t('طلب نشط بدون أي عرض منذ أكثر من 24 ساعة')}`, m.subs_expired > 0 && `${m.subs_expired} ${t('اشتراك منتهي لم يُجدَّد')}`, m.requests_with_offer_pct < 50 && `${t('فقط')} ${m.requests_with_offer_pct}% ${t('من الطلبات وصلها عرض')}`, m.top_exit_pages[0] && `${t('أكثر صفحة يخرج منها الناس:')} ${t(pageName(m.top_exit_pages[0].path))}`].filter(Boolean) as string[];
  const todo = [m.offices_pending > 0 && `${m.offices_pending} ${t('مكتب ينتظر الاعتماد')}`, m.contracts_new > 0 && `${m.contracts_new} ${t('طلب تعاقد جديد')}`, m.subs_ending_7d > 0 && `${m.subs_ending_7d} ${t('اشتراك ينتهي خلال 7 أيام')}`, m.requests_no_offer_24h > 0 && `${t('متابعة')} ${m.requests_no_offer_24h} ${t('طلب بلا عروض مع المكاتب')}`].filter(Boolean) as string[];
  return (
    <AdminShell title="مركز المتابعة" subtitle="" actions={<Btn variant="outline" onClick={() => csv(m.daily, "safqa-daily.csv")} className="h-10 w-auto px-3 text-sm"><Download className="size-4" />تصدير CSV</Btn>}>
      <div className="relative min-h-52 overflow-hidden rounded-lg border">
        <img src={operationsStill} width={1536} height={768} alt="مجسمات مبانٍ ومخطط عقاري" className="absolute inset-0 h-full w-full object-cover" />
        <div className="admin-glass relative m-5 w-fit max-w-[calc(100%-40px)] rounded-lg border p-5"><p className="text-xs font-semibold text-primary">صفقة / العمليات</p><h2 className="mt-2 text-2xl font-bold">نبض المنصة اليوم</h2><p className="mt-2 text-sm">{m.requests_today} طلب جديد · {m.offers_today} عرض · {live.length} متواجد الآن</p></div>
      </div>
      <section className="border-y py-6">
        <h2 className="flex items-center gap-2 text-lg font-bold"><Sun className="size-5 text-primary" />{t('تقرير اليوم')} — {new Date().toLocaleDateString(localeFor(lang), { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
        <div className="mt-3 grid gap-4 md:grid-cols-3">
          <div><p className="font-semibold">ماذا حدث آخر 24 ساعة</p><ul className="mt-1 list-disc space-y-1 ps-5 text-sm"><li>{m.users_today} مستخدم جديد ({delta(m.users_today, m.users_yesterday)} عن أمس)</li><li>{m.requests_today} طلب جديد ({delta(m.requests_today, m.requests_yesterday)})</li><li>{m.offers_today} عرض جديد</li><li>{m.opens_today} مرة فتح للتطبيق</li></ul></div>
          <div><p className="font-semibold">ما ينتظر فريقك اليوم</p><ul className="mt-1 list-disc space-y-1 ps-5 text-sm">{todo.length ? todo.map((x) => <li key={x}>{x}</li>) : <li>لا توجد مهام عاجلة</li>}</ul></div>
          <div><p className="font-semibold">تنبيهات</p><ul className="mt-1 list-disc space-y-1 ps-5 text-sm">{losses.length ? losses.slice(0, 3).map((x) => <li key={x}>{x}</li>) : <li>لا توجد مشاكل</li>}</ul></div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat featured label="المتواجدون الآن" value={<span className="flex items-center gap-2"><span className="size-3 animate-pulse rounded-full bg-success" />{live.length}</span>} sub={`${m.active_15m} ${t('جلسة نشطة آخر 15 دقيقة')}`} />
        <Stat to="/admin/users" label="إجمالي المستخدمين" value={m.users_total} sub={`+${m.users_today} اليوم`} />
        <Stat label="طلبات هذا الأسبوع" value={m.requests_week} sub={`${m.offers_week} عرض`} />
        <Stat label="طلبات وصلها عرض" value={`${m.requests_with_offer_pct}%`} />
      </div>

      <div className="grid gap-4 border-y py-5 lg:grid-cols-2">
        <section className="rounded-[22px] bg-card p-5"><h2 className="mb-3 flex items-center gap-2 font-bold"><TrendingUp className="size-5 text-success" />ما يكسبنا</h2><ul className="space-y-2 text-sm">{wins.length ? wins.map((x) => <li key={x}>• {x}</li>) : <li className="text-muted-foreground">لا توجد بيانات كافية بعد</li>}</ul></section>
        <section className="rounded-[22px] bg-card p-5"><h2 className="mb-3 flex items-center gap-2 font-bold"><TrendingDown className="size-5 text-destructive" />ما يخسرنا</h2><ul className="space-y-2 text-sm">{losses.length ? losses.map((x) => <li key={x}>• {x}</li>) : <li className="text-muted-foreground">لا توجد مشاكل واضحة</li>}</ul></section>
      </div>

      <section className="rounded-[22px] bg-card p-5">
        <h2 className="mb-4 font-bold">آخر 14 يوم</h2>
        <div className="flex h-40 items-end gap-1.5 overflow-x-auto">{m.daily.map((d) => (
          <div key={d.d} className="flex min-w-8 flex-1 flex-col items-center gap-1" title={`${d.d}: ${d.opens} فتح • ${d.requests} طلب • ${d.offers} عرض`}>
            <div className="flex h-32 w-full items-end justify-center gap-0.5">
              <span className="w-1/3 safqa-vbar rounded-t bg-primary/30" style={{ height: `${(d.opens / maxDay) * 100}%` }} />
              <span className="w-1/3 safqa-vbar rounded-t bg-primary" style={{ height: `${(d.requests / maxDay) * 100}%` }} />
              <span className="w-1/3 safqa-vbar rounded-t bg-bento-deep" style={{ height: `${(d.offers / maxDay) * 100}%` }} />
            </div><span className="text-[10px] text-muted-foreground">{d.d.slice(8, 10)}</span>
          </div>))}</div>
        <p className="mt-2 flex gap-4 text-xs"><span className="flex items-center gap-1"><span className="size-2.5 rounded-xl bg-primary/30" />فتح التطبيق</span><span className="flex items-center gap-1"><span className="size-2.5 rounded-xl bg-primary" />طلبات</span><span className="flex items-center gap-1"><span className="size-2.5 rounded-xl bg-success" />عروض</span></p>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <List title="أين المتواجدون الآن" icon={<Activity className="size-5 text-success" />} rows={livePages.map(([p, n]) => [pageName(p), n])} empty="لا أحد الآن" />
        <List title="أكثر الصفحات خروجًا (7 أيام)" icon={<AlertTriangle className="size-5 text-destructive" />} rows={m.top_exit_pages.map((x) => [pageName(x.path), x.n])} empty="لا توجد بيانات بعد" />
        <List title="أكثر المناطق طلبًا" rows={m.top_cities.map((x) => [x.city, x.n])} empty="لا توجد طلبات" />
      </div>
      <List title="أكثر الصفحات زيارة (7 أيام)" rows={m.top_pages.map((x) => [pageName(x.path), x.n])} empty="لا توجد بيانات بعد" />
      <PeriodComparison/>
    </AdminShell>
  );
}
function List({ title, rows, empty, icon }: { title: string; rows: [string, number][]; empty: string; icon?: React.ReactNode }) {
  const t = useT();
  return <section className="rounded-[22px] bg-card p-5"><h2 className="mb-3 flex items-center gap-2 font-bold">{icon}{t(title)}</h2>{rows.length ? <ul className="divide-y text-sm">{rows.map(([k, v]) => <li key={k} className="flex justify-between py-2"><span className="truncate">{t(k)}</span><span className="font-bold">{v}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">{t(empty)}</p>}</section>;
}

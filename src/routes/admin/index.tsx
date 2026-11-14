import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Users, Building2, CalendarDays, Check, LineChart, MessageCircle } from "lucide-react";
import { AdminShell, BentoLines, Card, Initials, Pill, RequestDrawer, Stat, offersLabel } from "@/components/safqa/admin";
import { OFFICES, purposeLabel, typeLabel, type Req } from "@/lib/data";
import { num } from "@/lib/format";
import { seo } from "@/lib/seo";
import { loadAdminUsers, useApp } from "@/lib/store";
import { dateAr } from "@/lib/format";

export const Route = createFileRoute("/admin/")({ head: () => seo("لوحة الإدارة", "نظرة عامة على المنصة."), component: Overview });

function Overview() {
  const app = useApp();
  const today = new Date().toISOString().slice(0, 10);
  const [from, setFrom] = useState(new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10));
  const [to, setTo] = useState(today);
  const [open, setOpen] = useState<Req | null>(null);
  const users = useQuery({ queryKey: ["admin-users", "", "", 0], queryFn: () => loadAdminUsers("", 0), enabled: !!app.cloudUser && app.role === "admin", refetchInterval: 30000 });
  const inRange = (iso: string) => iso.slice(0, 10) >= from && iso.slice(0, 10) <= to;
  const reqs = app.requests.filter((r) => inRange(r.createdAt));
  const approvedOffices = app.adminOffices.filter(o => o.status === 'approved');
  const offers = (id: string) => app.offers.filter((o) => o.requestId === id).length;
  const pending = app.adminOffices.filter(o => o.status === 'pending').length;
  const openTasks = app.tasks.filter((t) => t.status !== "done");
  const cities = Object.entries(reqs.reduce<Record<string, number>>((a, r) => ({ ...a, [r.city]: (a[r.city] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const maxCity = Math.max(1, ...cities.map((c) => c[1]));
  const dates = <div className="flex items-center gap-1 text-xs"><input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="h-9 rounded-full bg-card px-3" aria-label="من" />–<input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="h-9 rounded-full bg-card px-3" aria-label="إلى" /></div>;
  return (
    <AdminShell title="نظرة عامة" actions={dates}>
      {reqs.some(r => r.demo) && <p className="text-xs text-muted-foreground">الطلبات والعروض المعروضة تتضمن بيانات تجريبية</p>}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <Stat featured to="/admin/requests" label="الطلبات" value={reqs.length} sub="في الفترة المحددة" />
        <Stat to="/admin/requests" label="العروض" value={app.offers.filter((o) => reqs.some((r) => r.id === o.requestId)).length} sub="على الطلبات الحالية" />
        <Stat to="/admin/office-accounts" label="المكاتب" value={approvedOffices.length} sub="مكاتب معتمدة فعلية" />
        <Stat to="/admin/offices/mine" label="قيد المراجعة" value={pending} sub={pending ? "مكتب ينتظر الاعتماد" : "لا توجد طلبات جديدة"} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.6fr]">
        <Card className="xl:order-2" title="أحدث الطلبات" action={<Link to="/admin/requests" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">عرض الكل <ArrowLeft className="size-3 ltr:rotate-180" /></Link>}>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="bg-muted text-xs text-muted-foreground">{["رقم الطلب", "نوع العقار", "المدينة", "الميزانية المطلوبة", "العروض"].map((h, i) => <th key={h} className={`p-3 text-start font-normal ${i === 0 ? "rounded-s-[12px]" : ""} ${i === 4 ? "rounded-e-[12px]" : ""}`}>{h}</th>)}</tr></thead>
            <tbody>{reqs.filter((r) => r.status === "active").slice(0, 4).map((r) => <tr key={r.id} tabIndex={0} onClick={() => setOpen(r)} onKeyDown={(e) => e.key === "Enter" && setOpen(r)} className="cursor-pointer border-b last:border-0 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-primary">
              <td className="ltr p-4 text-start text-primary">{r.id}</td><td className="p-4 font-bold">{typeLabel(r.type)} {purposeLabel(r.purpose)}</td><td className="p-4">{r.city}</td><td className="ltr p-4 text-end">{num(r.min)} – {num(r.max)}</td><td className="p-4"><Pill>{offersLabel(offers(r.id))}</Pill></td></tr>)}</tbody></table>
            {reqs.length === 0 && <p className="p-6 text-center text-muted-foreground">لا توجد طلبات في هذه الفترة</p>}</div>
        </Card>
        <Card className="xl:order-1" title="متابعة اليوم" icon={<CalendarDays />} visual="workday">
          {openTasks.length ? <ul className="space-y-2 text-sm">{openTasks.slice(0, 4).map((t) => <li key={t.id} className="rounded-[12px] bg-muted px-3 py-2">{t.title}</li>)}<li><Link to="/admin/tasks" className="text-xs text-primary">كل المهام</Link></li></ul>
            : <div className="py-6 text-center"><span className="mx-auto grid size-12 place-items-center rounded-full bg-accent text-primary"><Check className="size-5" /></span><p className="mt-5 text-xl font-bold">كل شيء تحت المتابعة</p><p className="mt-3 text-sm text-muted-foreground">لا توجد مهام مضافة حاليًا</p></div>}
        </Card>
      </div>

      <Card title={`أحدث المستخدمين${users.data ? ` (${users.data.today} جديد اليوم)` : ""}`} icon={<Users />} action={<Link to="/admin/users" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">عرض الكل <ArrowLeft className="size-3 ltr:rotate-180" /></Link>}>
        {users.data?.rows.length ? <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{users.data.rows.slice(0, 4).map((u, i) => <li key={u.id}><Link to="/admin/users" className="flex items-center gap-3 rounded-[12px] bg-muted px-3 py-3"><Initials name={u.name || "؟"} tone={i} /><div className="min-w-0"><p className="truncate text-sm font-bold" data-user-content>{u.name || "بدون اسم"}</p><p className="mt-1 text-[11px] text-muted-foreground"><span dir="ltr" data-no-translate>{u.phone ? `+${u.phone}` : "—"}</span> • {dateAr(u.created_at)}</p></div></Link></li>)}</ul>
          : <p className="py-4 text-sm text-muted-foreground">{users.isLoading ? "جارٍ التحميل…" : "لا يوجد مستخدمون بعد"}</p>}
      </Card>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:order-3" title="المكاتب المسجلة" icon={<Building2 />} visual="architecture">
          <ul className="divide-y">{app.adminOffices.slice(0, 4).map((o, i) => <li key={o.user_id} className="flex items-center gap-3 py-3"><Initials name={o.name.replace("مكتب ", "")} tone={i} /><div><p className="text-sm">{o.name}</p><p className="mt-1 text-[11px] text-muted-foreground">{o.status === 'approved' ? 'معتمد' : 'قيد المتابعة'} • {o.city}</p></div></li>)}</ul>
          {!app.adminOffices.length && <p className="py-6 text-sm text-muted-foreground">لا توجد مكاتب مسجلة</p>}
        </Card>
        <Card className="lg:order-2" title="الطلبات حسب المدينة" icon={<LineChart />}>
          <p className="-mt-2 mb-6 text-xs text-muted-foreground">{reqs.length === 2 ? "طلبان" : `${reqs.length} طلب`} ضمن الفترة المحددة</p>
          <ul className="space-y-6">{cities.map(([c, n], i) => <li key={c} className="grid grid-cols-[4rem_1fr] items-center gap-4 text-sm"><span>{c}</span>
            <div className="h-9 overflow-hidden rounded-full bg-accent"><div className="safqa-bar relative h-full rounded-full" style={{ width: `${(n / maxCity) * 100}%`, ["--i" as string]: i }}>
              <div className={i % 2 ? "absolute inset-0 rounded-full border border-primary/40 bg-[repeating-linear-gradient(120deg,transparent_0_6px,var(--bento-green)_6px_7px)]" : "absolute inset-0 rounded-full bg-primary"} /><b className={`relative px-4 leading-9 ${i % 2 ? "text-primary" : "text-primary-foreground"}`}>{n}</b></div></div></li>)}
            {cities.length === 0 && <li className="text-sm text-muted-foreground">لا توجد طلبات</li>}</ul>
        </Card>
        <Card className="lg:order-1" deep icon={<MessageCircle />}>
          <BentoLines className="absolute inset-x-0 bottom-0 h-32 w-full text-primary-foreground/40" />
          <div className="relative"><p className="text-2xl font-bold">واتساب</p><span className="mt-4 inline-block rounded-full bg-primary-foreground/15 px-8 py-1 text-xs">غير متحقق</span>
            <p className="mt-4 text-xs opacity-90">راجع اتصال الحساب قبل تفعيل الرسائل</p>
            <Link to="/admin/whatsapp" className="mt-6 grid h-10 place-items-center rounded-full border border-primary-foreground/70 text-sm hover:bg-primary-foreground/10">إدارة الاتصال ←</Link></div>
        </Card>
      </div>
      <RequestDrawer req={open} onClose={() => setOpen(null)} />
    </AdminShell>
  );
}

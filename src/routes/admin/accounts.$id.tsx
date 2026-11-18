import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Building2, MessageCircle, Phone, UserRound } from "lucide-react";
import { AdminShell, Card, Initials, Pill } from "@/components/safqa/admin";
import { ConvertDialog } from "@/components/safqa/admin-users";
import { Btn, Row } from "@/components/safqa/ui";
import { loadAdminUserDetail, makeClientFromUser, useApp } from "@/lib/store";
import { dateAr, range, type Period } from "@/lib/format";
import { typeLabel, purposeLabel } from "@/lib/data";
import { seo } from "@/lib/seo";
import type { AdminUser } from "@/lib/admin-data";

export const Route = createFileRoute("/admin/accounts/$id")({ head: () => seo("ملف الحساب", "بيانات الباحث عن عقار أو المكتب العقاري وطلباته ونوع حسابه."), component: AccountProfile });

const OFFICE_ST: Record<string, string> = { pending: "قيد المراجعة", needs_info: "بحاجة لاستكمال", approved: "معتمد", rejected: "مرفوض", suspended: "موقوف" };
const REQ_ST: Record<string, string> = { active: "نشط", paused: "متوقف", closed: "مغلق", draft: "مسودة" };

function AccountProfile() {
  const { id } = Route.useParams();
  const app = useApp();
  const [convert, setConvert] = useState(false);
  const [busy, setBusy] = useState(false);
  const detail = useQuery({ queryKey: ["admin-user-detail", id], queryFn: () => loadAdminUserDetail(id), enabled: !!app.cloudUser && app.role === "admin", retry: false });
  const d = detail.data;
  if (!d) return <AdminShell title="ملف الحساب"><Card><p className="py-8 text-center">{detail.isError ? "تعذّر تحميل ملف الحساب" : detail.isPending ? "جارٍ التحميل…" : "الحساب غير موجود"}</p><div className="text-center"><Link to="/admin/users" className="text-primary underline">كل الحسابات</Link></div></Card></AdminShell>;
  const staff = d.roles.some((r) => r === "admin" || r === "super_admin");
  const isOffice = !!d.office || (d.saved_role === "office" && !d.roles.includes("client"));
  const kind = staff ? "فريق الإدارة" : d.office ? "مكتب عقاري" : isOffice ? "يريد التسجيل كمكتب" : "باحث عن عقار";
  const phone = d.phone ? `+${d.phone}` : null;
  const wa = (d.office?.phone || d.phone || "").replace(/\D/g, "");
  const toClient = async () => {
    if (!window.confirm("تحويل هذا الحساب إلى باحث عن عقار؟ سيُحذف ملف المكتب ويصير عميلًا في كل النظام.")) return;
    setBusy(true);
    try { await makeClientFromUser(d.id); toast.success("تم تحويل الحساب إلى باحث عن عقار"); await detail.refetch(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر تحويل الحساب"); }
    finally { setBusy(false); }
  };
  const asUser: AdminUser = { id: d.id, phone: d.phone, email: d.email, name: d.name, saved_role: d.saved_role, roles: d.roles, requests: d.requests.length, office_status: d.office?.status ?? null, office_name: d.office?.name ?? null, created_at: d.created_at, last_sign_in_at: d.last_sign_in_at };
  return (
    <AdminShell title={d.name || "بدون اسم"} subtitle={kind}>
      <div className="flex flex-wrap items-center gap-4 border-b pb-5">
        <Initials name={d.name || "؟"} />
        <div className="min-w-0 flex-1"><h1 className="text-2xl font-bold" data-user-content>{d.name || "بدون اسم"}</h1><p className="text-muted-foreground"><span dir="ltr" data-no-translate>{phone ?? d.email ?? "—"}</span></p></div>
        <Pill>{kind}</Pill>{d.suspended && <span className="rounded-full border border-destructive/50 px-3 py-1 text-xs text-destructive">موقوف</span>}
        <Link to={isOffice ? "/admin/office-signups" : "/admin/clients"} className="inline-flex h-10 items-center rounded-full border px-4 text-sm">رجوع للقائمة</Link>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="بيانات الحساب" icon={<UserRound />}>
          <Row label="رقم الجوال" value={<span dir="ltr" data-no-translate>{phone ?? "—"}</span>} />
          {d.email && <Row label="البريد" value={<span dir="ltr" data-no-translate>{d.email}</span>} />}
          <Row label="نوع الحساب" value={kind} />
          <Row label="تاريخ التسجيل" value={dateAr(d.created_at)} />
          <Row label="آخر دخول" value={d.last_sign_in_at ? dateAr(d.last_sign_in_at) : "—"} />
          <Row label="الطلبات" value={d.requests.length} />
          <Row label="عروض وصلته" value={d.offers_received} />
          {d.office && <Row label="عروض أرسلها" value={d.offers_sent} />}
          <Row label="تذاكر الدعم" value={d.tickets} />
          <div className="mt-4 flex flex-wrap gap-2">
            {wa && <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm hover:border-gold"><MessageCircle className="size-4" />واتساب</a>}
            {phone && <a href={`tel:${phone}`} className="inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm hover:border-gold"><Phone className="size-4" />اتصال</a>}
          </div>
        </Card>
        <Card title="نوع الحساب" icon={<Building2 />}>
          {staff ? <p className="text-sm text-muted-foreground">هذا حساب من فريق الإدارة؛ نوعه يُدار من صفحة الصلاحيات.</p> : <>
            <p className="text-sm text-muted-foreground">لو سجّل الشخص بالنوع الغلط، حوّله من هنا. التغيير يسري في لوحة التحكم والتطبيق، ويصله إشعار بذلك.</p>
            {d.office && <div className="mt-3"><Row label="اسم المكتب" value={<span data-user-content>{d.office.name}</span>} /><Row label="الحالة" value={OFFICE_ST[d.office.status] ?? d.office.status} /><Row label="المنطقة" value={d.office.city} /><Row label="واتساب المكتب" value={<span dir="ltr" data-no-translate>{d.office.phone || "—"}</span>} /></div>}
            <div className="mt-4 flex flex-wrap gap-2">
              {d.office && <Link to="/admin/offices/$id" params={{ id: d.id }} className="inline-flex h-11 items-center rounded-full border px-5 text-sm hover:border-gold">ملف المكتب والاعتماد</Link>}
              {!d.office && <Btn onClick={() => setConvert(true)}>تحويل إلى مكتب عقاري</Btn>}
              {isOffice && <Btn variant="outline" loading={busy} disabled={busy} onClick={() => void toClient()}>تحويل إلى باحث عن عقار</Btn>}
            </div>
          </>}
        </Card>
      </div>
      <Card title="طلباته العقارية">
        {!d.requests.length ? <p className="text-sm text-muted-foreground">لا توجد طلبات.</p> : <ul className="divide-y">{d.requests.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
            <div><p className="font-bold">{typeLabel(r.type as never)} {purposeLabel(r.purpose as never)}</p><p className="text-xs text-muted-foreground">{r.city}{r.districts?.length ? ` — ${r.districts.join("، ")}` : ""} • {dateAr(r.created_at)}</p></div>
            <div className="flex items-center gap-3">{typeof r.max === "number" && r.max > 0 && <span className="text-xs">{range(r.min ?? 0, r.max, (r.period ?? "once") as Period)}</span>}<Pill muted>{REQ_ST[r.status] ?? r.status}</Pill></div>
          </li>
        ))}</ul>}
      </Card>
      {convert && <ConvertDialog user={asUser} onClose={() => setConvert(false)} onDone={() => { setConvert(false); void detail.refetch(); }} />}
    </AdminShell>
  );
}

import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { createPortal } from "react-dom";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Ban, Download, MessageCircle, RotateCcw, Search, Trash2, UserRound, Users } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { adminDeleteUser, adminSetSuspended } from "@/lib/admin-users.functions";
import { SERVICE_CITIES } from "@/lib/service-area";
import { AdminShell, Card, Initials, Pill } from "@/components/safqa/admin";
import { Btn } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { loadAdminUsers, makeClientFromUser, makeOfficeFromUser, useApp } from "@/lib/store";
import type { AdminUser, AdminUserKind } from "@/lib/admin-data";

const OFFICE_ST: Record<string, string> = { pending: "مكتب قيد المراجعة", needs_info: "مكتب بحاجة لاستكمال", approved: "مكتب معتمد", rejected: "مكتب مرفوض", suspended: "مكتب موقوف" };
const isNew = (iso: string) => Date.now() - new Date(iso).getTime() < 864e5;
const field = "h-11 w-full rounded-[22px] border bg-card px-3 text-sm";

function kindLabel(u: AdminUser) {
  if (u.roles?.some((r) => r === "admin" || r === "super_admin")) return "فريق الإدارة";
  if (u.office_status) return OFFICE_ST[u.office_status] ?? "مكتب";
  return u.kind === "office" || (!u.kind && u.saved_role === "office") ? "يريد التسجيل كمكتب" : "عميل";
}

const TABS: { to: "/admin/users" | "/admin/clients" | "/admin/office-signups"; kind: AdminUserKind | ""; label: string }[] = [
  { to: "/admin/clients", kind: "client", label: "الباحثون عن عقار" },
  { to: "/admin/office-signups", kind: "office", label: "المكاتب العقارية" },
  { to: "/admin/users", kind: "", label: "كل الحسابات" },
];

/** One directory, split by account kind so seekers and offices never mix. */
export function UsersDirectory({ kind, title, subtitle }: { kind: AdminUserKind | ""; title: string; subtitle: string }) {
  const app = useApp();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [convert, setConvert] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState("");
  const suspendFn = useServerFn(adminSetSuspended);
  const deleteFn = useServerFn(adminDeleteUser);
  const refresh = () => void qc.invalidateQueries({ queryKey: ["admin-users"] });
  const suspend = async (u: AdminUser) => {
    const next = !u.suspended;
    if (next && !window.confirm(`إيقاف حساب «${u.name || "بدون اسم"}»؟ لن يستطيع الدخول حتى تعيد تفعيله.`)) return;
    setBusy(u.id);
    try { await suspendFn({ data: { userId: u.id, suspended: next } }); toast.success(next ? "تم إيقاف الحساب" : "تمت إعادة تفعيل الحساب"); refresh(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر تحديث الحساب"); }
    finally { setBusy(""); }
  };
  const remove = async (u: AdminUser) => {
    if (window.prompt(`سيُحذف حساب «${u.name || "بدون اسم"}» وكل طلباته وملفاته نهائيًا.\nاكتب «حذف» للتأكيد:`)?.trim() !== "حذف") return;
    setBusy(u.id);
    try { await deleteFn({ data: { userId: u.id, confirmation: "حذف" } }); toast.success("تم حذف الحساب"); refresh(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر حذف الحساب"); }
    finally { setBusy(""); }
  };
  const toClient = async (u: AdminUser) => {
    if (!window.confirm(`تحويل «${u.office_name || u.name || "بدون اسم"}» إلى حساب باحث عن عقار؟ سيُحذف ملف المكتب ويصير الحساب عميلًا في كل النظام.`)) return;
    setBusy(u.id);
    try { await makeClientFromUser(u.id); toast.success("تم تحويل الحساب إلى باحث عن عقار"); refresh(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر تحويل الحساب"); }
    finally { setBusy(""); }
  };
  const exportCsv = async () => {
    try {
      const all = await loadAdminUsers(q, 0, kind, 1000);
      const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
      const rows = [["الاسم", "النوع", "رقم الجوال", "اسم المكتب", "واتساب المكتب", "منطقة المكتب", "عدد الطلبات", "تاريخ التسجيل"], ...all.rows.map((u) => [u.name, kindLabel(u), u.phone ? `+${u.phone}` : u.email ?? "", u.office_name ?? "", u.office_phone ?? "", u.office_city ?? "", u.requests, u.created_at.slice(0, 10)])];
      const blob = new Blob(["\ufeff" + rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `safqa-${kind || "accounts"}-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
    } catch { toast.error("تعذّر تصدير الأرقام"); }
  };
  const { data, isLoading, error } = useQuery({ queryKey: ["admin-users", kind, q, page], queryFn: () => loadAdminUsers(q, page * 50, kind), enabled: !!app.cloudUser && app.role === "admin", placeholderData: keepPreviousData, refetchInterval: 30000 });
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / 50));
  return (
    <AdminShell title={title} subtitle={subtitle}>
      <nav aria-label="أقسام الحسابات" className="flex flex-wrap gap-2">{TABS.map((tab) => <Link key={tab.to} to={tab.to} aria-current={tab.kind === kind ? "page" : undefined} className={`inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm transition-colors ${tab.kind === kind ? "border-primary bg-accent font-bold text-accent-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}>{tab.label}{tab.kind && data?.counts && <span className="rounded-full bg-background px-2 text-xs">{data.counts[tab.kind]}</span>}</Link>)}</nav>
      <div className="grid gap-5 sm:grid-cols-2">
        <Card title="جدد آخر 24 ساعة" icon={<Users />}><p className="text-[34px] font-bold leading-none">{data?.today ?? "—"}</p></Card>
        <Card title={kind === "client" ? "الباحثون عن عقار" : kind === "office" ? "المكاتب العقارية" : "إجمالي الحسابات"} icon={<Users />}><p className="text-[34px] font-bold leading-none">{data?.total ?? "—"}</p></Card>
      </div>
      <Card>
        <div className="flex flex-wrap gap-3"><label className="relative block min-w-[220px] flex-1"><Search className="pointer-events-none absolute start-3 top-3 size-5 text-muted-foreground" /><input aria-label="بحث" placeholder="ابحث بالاسم أو الرقم أو اسم المكتب" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} className={`${field} ps-10`} /></label><button type="button" onClick={() => void exportCsv()} className="inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm hover:border-gold"><Download className="size-4" />تصدير الأرقام (Excel)</button></div>
      </Card>
      {error && <p role="alert" className="text-destructive">تعذّر تحميل المستخدمين. تأكد أنك مسجّل كمدير.</p>}
      {isLoading ? <p>جارٍ التحميل…</p> : !data?.rows.length ? <Card>{kind === "client" ? "لا يوجد باحثون عن عقار مطابقون." : kind === "office" ? "لا توجد مكاتب مطابقة." : "لا يوجد مستخدمون مطابقون."}</Card> : (
        <Card>
          <ul className="divide-y">{data.rows.map((u, i) => {
            const staff = u.roles?.some((r) => r === "admin" || r === "super_admin");
            return (
              <li key={u.id} className="flex flex-wrap items-center gap-3 py-4">
                <Initials name={u.name || "؟"} tone={i} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-bold"><Link to="/admin/accounts/$id" params={{ id: u.id }} className="hover:text-primary hover:underline" data-user-content>{u.name || "بدون اسم"}</Link>{isNew(u.created_at) && <Pill>جديد</Pill>}{u.suspended && <span className="rounded-full border border-destructive/50 px-2 text-xs text-destructive">موقوف</span>}</p>
                  <p className="mt-1 text-xs text-muted-foreground"><span dir="ltr" data-no-translate>{u.phone ? `+${u.phone}` : u.email ?? "—"}</span> • سجّل {dateAr(u.created_at)}{u.last_sign_in_at ? ` • آخر دخول ${dateAr(u.last_sign_in_at)}` : ""}</p>
                  <p className="mt-1 text-xs">{kindLabel(u)}{u.office_name ? <> • <span data-user-content>{u.office_name}</span></> : null} • {u.requests} طلب</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link to="/admin/accounts/$id" params={{ id: u.id }} className="inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs hover:border-gold"><UserRound className="size-4" />الملف</Link>
                  {(u.office_phone || u.phone) && <a href={`https://wa.me/${(u.office_phone || u.phone || "").replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs hover:border-gold"><MessageCircle className="size-4" />واتساب</a>}
                  {u.requests > 0 && <Link to="/admin/requests" search={{}} className="grid h-10 place-items-center rounded-full border px-4 text-xs">الطلبات</Link>}
                  {u.office_status ? <Link to="/admin/offices/$id" params={{ id: u.id }} className="grid h-10 place-items-center rounded-full border px-4 text-xs">ملف المكتب</Link>
                    : !staff && <Btn className="h-10 px-4 text-xs" onClick={() => setConvert(u)}>تحويل إلى مكتب</Btn>}
                  {!staff && u.kind === "office" && <button type="button" disabled={busy === u.id} onClick={() => void toClient(u)} className="inline-flex h-10 items-center rounded-full border px-4 text-xs hover:border-gold disabled:opacity-50">تحويل إلى عميل</button>}
                  {!staff && <>
                    <button type="button" disabled={busy === u.id} onClick={() => void suspend(u)} className="inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-xs hover:border-gold disabled:opacity-50">{u.suspended ? <><RotateCcw className="size-4" />إعادة التفعيل</> : <><Ban className="size-4" />إيقاف الحساب</>}</button>
                    <button type="button" disabled={busy === u.id} onClick={() => void remove(u)} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-destructive/40 px-4 text-xs text-destructive hover:bg-destructive/10 disabled:opacity-50"><Trash2 className="size-4" />حذف</button>
                  </>}
                </div>
              </li>
            );
          })}</ul>
          {pages > 1 && <div className="mt-4 flex items-center justify-center gap-3 text-sm"><Btn variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>السابق</Btn><span>{page + 1} / {pages}</span><Btn variant="outline" disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>التالي</Btn></div>}
        </Card>
      )}
      {convert && <ConvertDialog user={convert} onClose={() => setConvert(null)} onDone={() => { setConvert(null); void qc.invalidateQueries({ queryKey: ["admin-users"] }); }} />}
    </AdminShell>
  );
}

export function ConvertDialog({ user, onClose, onDone }: { user: AdminUser; onClose: () => void; onDone: () => void }) {
  const [name, setName] = useState(user.name ? `مكتب ${user.name}` : "");
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState(user.phone ? `+${user.phone}` : "");
  const [approve, setApprove] = useState(true);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await makeOfficeFromUser(user.id, name, city, phone, approve); toast.success(approve ? "تم تحويل الحساب إلى مكتب معتمد" : "تم تحويل الحساب إلى مكتب قيد المراجعة"); onDone(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر تحويل الحساب"); }
    finally { setBusy(false); }
  };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="تحويل إلى مكتب" className="fixed inset-0 z-50 grid place-items-center bg-foreground/50 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="w-full max-w-md space-y-3 rounded-lg border bg-background p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <p className="text-lg font-bold">تحويل «<span data-user-content>{user.name || "بدون اسم"}</span>» إلى مكتب عقاري</p>
        <p className="text-xs text-muted-foreground">سيدخل صاحب الحساب بنفس رقمه ويجد لوحة المكتب، وتبقى طلباته السابقة محفوظة. يبدأ المكتب بتغطية كل أحياء المنطقة وكل أنواع العقار، ويستطيع تعديلها لاحقًا.</p>
        <label className="block text-sm">اسم المكتب<input value={name} onChange={(e) => setName(e.target.value)} className={`${field} mt-1`} /></label>
        <label className="block text-sm">المنطقة<select value={city} onChange={(e) => setCity(e.target.value)} className={`${field} mt-1`}><option value="">اختر المنطقة</option>{SERVICE_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
        <label className="block text-sm">واتساب المكتب<input dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${field} mt-1`} /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={approve} onChange={(e) => setApprove(e.target.checked)} className="size-4 accent-primary" />اعتماد المكتب الآن (تبدأ الفترة التجريبية 14 يومًا)</label>
        <div className="grid grid-cols-2 gap-2 pt-2"><Btn loading={busy} disabled={busy || name.trim().length < 2 || city.trim().length < 2} onClick={() => void submit()}>تحويل</Btn><Btn variant="outline" onClick={onClose}>إلغاء</Btn></div>
      </div>
    </div>,
    document.body,
  );
}

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Btn, Field, Pill, Segmented } from "./ui";
import { useApp, addWorkTask, changeWorkTask, refreshWork } from "@/lib/store";
import { useT } from "@/lib/prefs";
import { visibleInterval } from "@/lib/visibility";
export function Tasks({ admin = false }: { admin?: boolean }) {
  const app = useApp(); const t = useT();
  const [title, setTitle] = useState(""); const [due, setDue] = useState(""); const [assignee, setAssignee] = useState("");
  const [tab, setTab] = useState("open"); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [selectedOffice, setSelectedOffice] = useState("");
  useEffect(() => { void refreshWork().catch((e) => setError(e.message)); return visibleInterval(() => void refreshWork().catch(() => {}), 15000); }, [app.cloudUser]);
  const memberships = app.team.filter((m) => m.user_id === app.cloudUser && m.status === "active");
  const office = admin ? null : selectedOffice || (app.role === "office" ? app.cloudUser : memberships[0]?.office_id);
  const canCreate = admin || office === app.cloudUser || memberships.some((m) => m.office_id === office && m.role === "manager");
  const rows = app.tasks.filter((task) => (admin ? task.office_id === null : task.office_id === office || app.team.some((m) => m.office_id === task.office_id && m.user_id === app.cloudUser)) && (tab === "done" ? task.status === "done" : task.status !== "done"));
  const submit = async () => { if (!title.trim()) return; setBusy(true); setError(""); try { await addWorkTask(title, office ?? null, due, assignee || null); setTitle(""); } catch(e) { setError(e instanceof Error ? e.message : t("تعذّر إنشاء المهمة")); } finally { setBusy(false); } };
  return <div className="space-y-4">
    {!app.cloudUser ? <p className="text-sm text-muted-foreground">{t("المهام تحتاج حسابًا حقيقيًا؛ الدخول التجريبي لا يحفظ مهامًا مشتركة")}</p> : <>
    {!admin && memberships.length > 0 && <select aria-label={t("المكتب")} className="h-12 w-full rounded-lg border bg-card px-3" value={office ?? ""} onChange={(e) => setSelectedOffice(e.target.value)}>{app.role === "office" && <option value={app.cloudUser ?? ""}>{t("مكتبي")}</option>}{memberships.map((m, i) => <option key={m.id} value={m.office_id}>{t("الفريق")} {i + 1}</option>)}</select>}
    {canCreate && <div className="grid items-end gap-3 md:grid-cols-2"><Field label="عنوان المهمة" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} /><Field label="موعد المهمة" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
      {!admin && <label className="text-sm">{t("المسؤول")}<select className="mt-1 h-12 w-full rounded-lg border bg-card px-3" value={assignee} onChange={(e) => setAssignee(e.target.value)}><option value="">{t("غير محدد")}</option><option value={app.cloudUser ?? ""}>{t("أنت")}</option>{app.team.filter((m) => m.status === "active" && m.user_id && m.office_id === office).map((m) => <option key={m.id} value={m.user_id ?? ""}>{m.email}</option>)}</select></label>}
      <Btn loading={busy} disabled={!title.trim()} onClick={submit}>{t("إضافة مهمة")}</Btn></div>}
    <Segmented value={tab} onChange={setTab} options={[{ id: "open", label: "المهام المفتوحة" }, { id: "done", label: "المهام المكتملة" }]} />
    {!rows.length && <p className="py-6 text-center text-muted-foreground">{t("لا توجد مهام")}</p>}
    {rows.map((task) => <article key={task.id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4"><div className="min-w-0 flex-1"><h3 className="break-words font-semibold">{t(task.title)}</h3>{task.due_at && <p className="text-xs text-muted-foreground">{new Date(task.due_at).toLocaleDateString()}</p>}</div>{task.source_key && <Pill>{t("تلقائية")}</Pill>}<select aria-label={t("حالة المهمة")} className="h-11 rounded-lg border bg-background px-2 text-sm" value={task.status} onChange={(e) => void changeWorkTask(task.id, e.target.value).catch((e) => toast.error(e.message))}><option value="open">{t("مفتوحة")}</option><option value="working">{t("قيد العمل")}</option><option value="done">{t("مكتملة")}</option></select></article>)}
    </>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </div>;
}

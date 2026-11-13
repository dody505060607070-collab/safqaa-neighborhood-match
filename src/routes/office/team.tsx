import { createFileRoute } from "@tanstack/react-router";
import { Trash2, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Chip, Field, Initials, LinkBtn, MobileFrame, Pill, Sheet, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { acceptTeamInvite, refreshWork, saveTeamMember, useApp } from "@/lib/store";
import { useT } from "@/lib/prefs";
export const Route = createFileRoute("/office/team")({ head: () => seo("فريق المكتب", "دعوة الأعضاء وإدارة صلاحياتهم."), component: () => <RequireAuth><Team /></RequireAuth> });
function Team() {
  const app = useApp(); const t = useT();
  const [open, setOpen] = useState(false); const [email, setEmail] = useState(""); const [role, setRole] = useState("employee");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { void refreshWork().catch((e) => setErr(e.message)); }, [app.cloudUser]);
  const save = async () => { setBusy(true); setErr(""); try { await saveTeamMember(email, role); setOpen(false); setEmail(""); toast.success(t("تم حفظ الدعوة؛ تظهر للعضو عند الدخول ببريده المؤكد")); } catch(e) { setErr(e instanceof Error ? e.message : "تعذّر حفظ الدعوة"); } finally { setBusy(false); } };
  return <MobileFrame><TopBar title="فريق المكتب" backTo="/account" /><Body>
    {!app.cloudUser && <p className="text-sm text-muted-foreground">{t("دعوات الفريق تحتاج حسابًا حقيقيًا؛ لم تُرسل أي دعوة تجريبية")}</p>}
    {app.role === "office" && <Btn disabled={!app.cloudUser} onClick={() => setOpen(true)}><UserPlus className="size-5" />دعوة عضو</Btn>}
    {app.team.map((m) => <div key={m.id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-4"><Initials name={m.email} /><div className="min-w-0 flex-1"><p className="break-all text-sm font-bold" dir="ltr">{m.email}</p><p className="text-xs text-muted-foreground">{t(m.role === "manager" ? "إدارة الموظفين والمهام" : "متابعة المهام المسندة إليه")}</p></div><Pill>{t(m.status === "pending" ? "بانتظار القبول" : "نشط")}</Pill>{m.status === "pending" && m.email.toLowerCase() === app.email.toLowerCase() ? <Btn className="w-auto" onClick={() => void acceptTeamInvite(m.id).catch((e) => toast.error(e.message))}>قبول الدعوة</Btn> : m.office_id === app.cloudUser ? <Btn className="size-11 w-11 px-0" variant="ghost" aria-label={t("إزالة العضو")} onClick={() => void saveTeamMember(m.email, m.role, true).catch((e) => toast.error(e.message))}><Trash2 className="size-4" /></Btn> : null}</div>)}
    <LinkBtn to="/office/tasks" variant="outline">مهام المكتب</LinkBtn>
    {err && !open && <p role="alert" className="text-sm text-destructive">{err}</p>}
  </Body><Sheet open={open} onClose={() => setOpen(false)} title="دعوة عضو"><Field label="البريد الإلكتروني للعضو" type="email" dir="ltr" value={email} error={err} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" /><div className="my-4 flex gap-2"><Chip active={role === "manager"} onClick={() => setRole("manager")}>مدير</Chip><Chip active={role === "employee"} onClick={() => setRole("employee")}>موظف</Chip></div><Btn loading={busy} onClick={save}>حفظ الدعوة</Btn></Sheet></MobileFrame>;
}

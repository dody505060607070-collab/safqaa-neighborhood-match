import { createFileRoute } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { OfficeGate } from "@/components/safqa/office";
import { Body, Btn, Chip, Field, Initials, MobileFrame, Pill, Sheet, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/office/team")({ head: () => seo("فريق المكتب", "دعوة الأعضاء وإدارة صلاحياتهم."), component: () => <OfficeGate needEntitlement={false}><Team /></OfficeGate> });
type Role = "مالك" | "مدير" | "موظف";
const PERMS: Record<Role, string> = { مالك: "كل الصلاحيات بما فيها الاشتراك والفريق", مدير: "الطلبات والعروض والعقارات والفريق", موظف: "الطلبات والعروض والمحادثات" };
function Team() {
  const [members, setMembers] = useState<{ name: string; phone: string; role: Role; pending?: boolean }[]>([{ name: "أنت", phone: "", role: "مالك" }]);
  const [open, setOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<Role>("موظف");
  const [err, setErr] = useState("");
  return (
    <MobileFrame>
      <TopBar title="فريق المكتب" backTo="/office/home" />
      <Body>
        <Btn onClick={() => setOpen(true)}><UserPlus className="size-5" />دعوة عضو</Btn>
        {members.map((m, i) => (
          <div key={i} className="flex items-center gap-3 rounded-[18px] border bg-card p-4"><Initials name={m.name} />
            <div className="flex-1"><p className="font-bold">{m.name}</p><p className="text-xs text-muted-foreground">{PERMS[m.role]}</p></div>
            {m.pending ? <Pill tone="gold">دعوة مرسلة</Pill> : <Pill>{m.role}</Pill>}</div>))}
      </Body>
      <Sheet open={open} onClose={() => setOpen(false)} title="دعوة عضو">
        <Field label="رقم جوال العضو" dir="ltr" inputMode="numeric" value={phone} error={err} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} placeholder="5XXXXXXXX" />
        <div className="my-4 flex gap-2">{(["مدير", "موظف"] as Role[]).map((r) => <Chip key={r} active={role === r} onClick={() => setRole(r)}>{r}</Chip>)}</div>
        <p className="mb-4 text-xs text-muted-foreground">{PERMS[role]}</p>
        <Btn onClick={() => { if (!/^5\d{8}$/.test(phone)) return setErr("رقم غير صحيح"); setMembers([...members, { name: `عضو ${phone.slice(-4)}`, phone, role, pending: true }]); setOpen(false); setPhone(""); setErr(""); toast.success("تم تسجيل الدعوة. سيصل العضو عند دخوله بهذا الرقم."); }}>إرسال الدعوة</Btn>
      </Sheet>
    </MobileFrame>
  );
}

import { Link } from "@tanstack/react-router";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";
import { RequireAuth } from "./guards";
import { Empty, LinkBtn, MobileFrame, BottomNav } from "./ui";
import { officeCanReceive, type MatchOffice } from "@/lib/matching";
import type { AppState } from "@/lib/store";
import { useApp } from "@/lib/store";

export const asMatchOffice = (o: AppState["office"]): MatchOffice => ({
  status: o.status === "none" ? "pending" : o.status, entitlement: o.entitlement, coverage: o.coverage,
  types: o.types as MatchOffice["types"], purposes: o.purposes as MatchOffice["purposes"],
});
export function visibleRequests(app: AppState) {
  const mo = asMatchOffice(app.office);
  return app.requests.filter((r) => officeCanReceive(mo, { city: r.city, districts: r.districts.includes("كل الأحياء") ? (mo.coverage.find((c) => c.city === r.city)?.districts as string[] | undefined) ?? [] : r.districts, type: r.type, purpose: r.purpose, status: r.status }) || (r.districts.includes("كل الأحياء") && officeCanReceive(mo, { ...r, districts: ["*"] }) ) || (r.districts.includes("كل الأحياء") && mo.coverage.some((c) => c.city === r.city) && officeCanReceive({ ...mo, coverage: [{ city: r.city, districts: "all" }] }, r)));
}
/** Office pages: approved + entitled offices only, otherwise explain why. */
export function OfficeGate({ children, needEntitlement = true }: { children: ReactNode; needEntitlement?: boolean }) {
  return <RequireAuth role="office"><Inner need={needEntitlement}>{children}</Inner></RequireAuth>;
}
function Inner({ children, need }: { children: ReactNode; need: boolean }) {
  const { office } = useApp();
  if (office.status !== "approved")
    return <MobileFrame><div className="flex-1 p-6 pt-20"><Empty icon={ShieldCheck} title={office.status === "none" ? "أكمل تسجيل مكتبك" : "حساب المكتب غير معتمد بعد"} desc="لا يمكن الاطلاع على تفاصيل الطلبات قبل اعتماد المكتب." action={<LinkBtn to={office.status === "none" ? "/partner" : "/office/verification"}>{office.status === "none" ? "تسجيل المكتب" : "حالة التحقق"}</LinkBtn>} /></div><BottomNav kind="office" /></MobileFrame>;
  return <>
    {need && office.entitlement === "expired" && <div className="mx-auto flex max-w-[480px] items-center gap-2 bg-destructive-soft px-6 py-3 text-sm text-destructive"><AlertTriangle className="size-4" />انتهت الفترة التجريبية. لا تصلك طلبات جديدة ولا يمكنك إرسال عروض. <Link to="/office/subscription" className="font-bold underline">التفاصيل</Link></div>}
    {children}
  </>;
}

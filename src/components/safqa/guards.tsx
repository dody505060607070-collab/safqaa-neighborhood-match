import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { setState, useApp, type Role } from "@/lib/store";
import { Empty, LinkBtn, MobileFrame } from "./ui";
import { ShieldAlert } from "lucide-react";
import { needsPhoneCompletion } from '@/lib/auth-access';

/** Requires phone verification; remembers where to return after login. */
export function RequireAuth({ children, role }: { children: ReactNode; role?: Role }) {
  const app = useApp();
  const nav = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    if (app.ready && needsPhoneCompletion(app.cloudUser, app.phone, app.role)) { setState(() => ({ afterAuth: path })); nav({ to: "/auth/complete", replace: true }); }
    else if (app.ready && !app.verified) { setState(() => ({ afterAuth: path })); nav({ to: "/auth/phone", replace: true }); }
  }, [app.ready, app.verified, app.cloudUser, app.phone, app.role, path, nav]);
  if (!app.ready || !app.verified || needsPhoneCompletion(app.cloudUser, app.phone, app.role)) return <MobileFrame><div className="space-y-3 p-6"><div className="skeleton h-10" /><div className="skeleton h-28" /><div className="skeleton h-28" /></div></MobileFrame>;
  if (role && app.role !== role) return <MobileFrame><div className="p-6 pt-24"><Empty icon={ShieldAlert} title="لا تملك صلاحية الوصول" desc="هذه الصفحة متاحة لنوع حساب آخر." action={<LinkBtn to="/">العودة</LinkBtn>} /></div></MobileFrame>;
  return <>{children}</>;
}

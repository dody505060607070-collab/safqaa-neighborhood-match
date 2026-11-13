import { createFileRoute, redirect } from "@tanstack/react-router";
import { seo } from "@/lib/seo";

// Email and Google sign-in were removed: phone (WhatsApp code) is the only sign-in method.
export const Route = createFileRoute("/auth/account")({ head: () => seo("تسجيل الدخول", "الدخول إلى صفقة برقم الهاتف ورمز واتساب."), beforeLoad: () => { throw redirect({ to: "/auth/phone" }); } });

import { createFileRoute, redirect } from "@tanstack/react-router";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/splash")({ head: () => seo("افتتاح صفقة", "انتقل إلى تطبيق صفقة العقاري."), beforeLoad: () => { throw redirect({ to: "/" }); } });

import { createFileRoute } from "@tanstack/react-router";
import { UsersDirectory } from "@/components/safqa/admin-users";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/office-signups")({ head: () => seo("المكاتب العقارية", "المكاتب المسجلة ومن يرغب في التسجيل كمكتب."), component: () => <UsersDirectory kind="office" title="المكاتب العقارية" subtitle="كل مكتب سجّل أو طلب التسجيل كمكتب، الأحدث أولًا." /> });

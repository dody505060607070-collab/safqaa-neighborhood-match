import { createFileRoute } from "@tanstack/react-router";
import { UsersDirectory } from "@/components/safqa/admin-users";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/users")({ head: () => seo("كل الحسابات", "كل الحسابات المسجلة في صفقة."), component: () => <UsersDirectory kind="" title="كل الحسابات" subtitle="كل من سجّل في صفقة، الأحدث أولًا." /> });

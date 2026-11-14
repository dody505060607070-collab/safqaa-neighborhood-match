import { createFileRoute } from "@tanstack/react-router";
import { UsersDirectory } from "@/components/safqa/admin-users";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/clients")({ head: () => seo("الباحثون عن عقار", "العملاء الذين سجّلوا للبحث عن عقار وطلباتهم."), component: () => <UsersDirectory kind="client" title="الباحثون عن عقار" subtitle="العملاء الذين دخلوا يبحثون عن عقار، الأحدث أولًا." /> });

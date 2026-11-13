import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/safqa/admin";
import { Tasks } from "@/components/safqa/tasks";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/admin/tasks")({ head: () => seo("مهام الإدارة", "مراجعة المكاتب ومتابعة التعاقدات والمهام."), component: () => <AdminShell title="مهام الإدارة"><Tasks admin /></AdminShell> });

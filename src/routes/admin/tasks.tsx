import { createFileRoute } from "@tanstack/react-router";
import { AdminShell } from "@/components/safqa/admin";
import { AdminTasks } from "@/components/safqa/admin-tasks";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/admin/tasks")({ head: () => seo("الموظفون ومهام الإدارة", "إدارة الموظفين وتفاصيل المهام ومواعيدها ومتابعة إرسالها."), component: () => <AdminShell title="الموظفون ومهام الإدارة" subtitle=""><AdminTasks /></AdminShell> });

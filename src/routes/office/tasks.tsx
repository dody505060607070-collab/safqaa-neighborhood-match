import { createFileRoute } from "@tanstack/react-router";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, MobileFrame, TopBar } from "@/components/safqa/ui";
import { Tasks } from "@/components/safqa/tasks";
import { seo } from "@/lib/seo";
export const Route = createFileRoute("/office/tasks")({ head: () => seo("مهام المكتب", "متابعة مهام فريق مكتبك ومواعيدها."), component: () => <RequireAuth><MobileFrame><TopBar title="مهام المكتب" backTo="/account" /><Body><Tasks /></Body></MobileFrame></RequireAuth> });

import { createFileRoute } from "@tanstack/react-router";
import { OfficeGate } from "@/components/safqa/office";
import { PropertyForm } from "@/components/safqa/property-form";
import { MobileFrame, TopBar } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/office/properties/new")({
  validateSearch: (s: Record<string, unknown>) => ({ edit: typeof s["edit"] === "string" ? s["edit"] : undefined, back: typeof s["back"] === "string" ? s["back"] : undefined }),
  head: () => seo("إضافة عقار", "أضف عقارًا أو عدّل بياناته."), component: () => <OfficeGate><Page /></OfficeGate>,
});
function Page() {
  const { edit, back } = Route.useSearch();
  const app = useApp();
  const initial = edit ? app.properties.find((p) => p.id === edit) : undefined;
  return <MobileFrame><TopBar title={initial ? "تعديل عقار" : "إضافة عقار"} /><PropertyForm key={initial?.id ?? "new"} {...(initial ? { initial } : {})} returnTo={back ?? "/office/properties"} /></MobileFrame>;
}

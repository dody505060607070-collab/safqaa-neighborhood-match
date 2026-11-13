import { BadgeCheck, MessageCircle, Tag, type LucideIcon } from "lucide-react";
import { officeById } from "@/lib/data";
import { price } from "@/lib/format";
import type { AppState } from "@/lib/store";

export interface NotifItem { icon: LucideIcon; title: string; body: string; to: string; params?: Record<string, string> }
export function notifItems(app: AppState): NotifItem[] {
  if (app.role === "office") return [{ icon: BadgeCheck, title: "حالة مكتبك", body: "اطّلع على حالة التحقق والاشتراك", to: "/office/verification" }];
  return [
    ...app.offers.filter((o) => o.status !== "withdrawn").slice(0, 4).map((o) => ({ icon: Tag, title: `عرض جديد على ${o.requestId}`, body: `${officeById(o.officeId)?.name ?? "مكتب عقاري"} • ${price(o.price, o.period)}`, to: "/offers/$id", params: { id: o.id } })),
    ...app.threads.filter((t) => t.unread).map((t) => ({ icon: MessageCircle, title: "رسالة جديدة", body: officeById(t.officeId)?.name ?? "", to: "/messages/$id", params: { id: t.id } })),
  ];
}

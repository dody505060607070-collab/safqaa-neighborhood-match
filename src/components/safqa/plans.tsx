import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "./ui";

export const periodLabel = (p: string) => (p === "yearly" ? "سنويًا" : "شهريًا");
export function Plans() {
  const { data, isLoading } = useQuery({ queryKey: ["plans"], queryFn: async () => (await supabase.from("plans").select("id,name,period,price_sar").eq("active", true).order("price_sar")).data ?? [] });
  const priced = (data ?? []).filter((p) => p.price_sar != null);
  if (isLoading) return null;
  if (!priced.length) return <Card className="text-center"><b>الأسعار قريبًا</b><p className="text-sm text-muted-foreground">تواصل معنا للتعاقد وسنفعّل اشتراك مكتبك.</p></Card>;
  return (
    <div className="space-y-2">
      {priced.map((p) => (
        <Card key={p.id} className="flex items-center justify-between"><b>{p.name}</b><span><b className="text-lg">{Number(p.price_sar).toLocaleString("ar-SA")}</b> ريال {periodLabel(p.period)}</span></Card>
      ))}
      <p className="rounded-[12px] border border-dashed border-gold p-3 text-center text-xs">الدفع بالبطاقة داخل التطبيق غير مفعّل بعد. اطلب التعاقد ليتم تفعيل اشتراكك.</p>
    </div>
  );
}

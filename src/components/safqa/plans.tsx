import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "./ui";
import { Layers3 } from 'lucide-react';
import { useT } from '@/lib/prefs';
import { useHidePaidSubscriptions } from '@/lib/native';

export const periodLabel = (p: string) => (p === "yearly" ? "سنويًا" : "شهريًا");
export function Plans() {
  const t = useT();
  const hidePaid = useHidePaidSubscriptions();
  const { data, isLoading } = useQuery({ queryKey: ["plans"], queryFn: async () => (await supabase.from("plans").select("id,name,period,price_sar").eq("active", true).order("price_sar")).data ?? [], enabled: !hidePaid });
  if (hidePaid) return <Card className="text-center"><p>{t('لإدارة اشتراكك تواصل مع فريق صفقة')}</p></Card>;
  if (isLoading) return null;
  if (!data?.length) return <Card className="text-center"><b>{t('الأسعار قريبًا')}</b><p className="text-sm text-muted-foreground">{t('تواصل معنا للتعاقد وسنفعّل اشتراك مكتبك.')}</p></Card>;
  return (
    <div className="space-y-2">
      {data.map((p) => (
        <Card key={p.id} className="space-y-3 rounded-lg border p-5"><Layers3 className="size-6 text-primary" /><h3 className="break-words text-xl font-bold">{p.name}</h3><p className="text-2xl font-bold">{p.price_sar == null ? t('الأسعار قريبًا') : Number(p.price_sar).toLocaleString('ar-SA')} {p.price_sar != null && <span className="text-sm font-normal">{t('ريال')}</span>}</p><p className="text-sm text-muted-foreground">{t(periodLabel(p.period))}</p></Card>
      ))}
      <p className="rounded-[22px] border border-dashed border-gold p-3 text-center text-xs">الدفع بالبطاقة داخل التطبيق غير مفعّل بعد. اطلب التعاقد ليتم تفعيل اشتراكك.</p>
    </div>
  );
}

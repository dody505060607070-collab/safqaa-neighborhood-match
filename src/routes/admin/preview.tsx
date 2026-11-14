import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "@/components/safqa/admin";
import { seo } from "@/lib/seo";
import { useUiPrefs } from '@/lib/prefs';
import { LanguagePicker } from '@/components/safqa/language-picker';
import { Segmented, DemoTag } from '@/components/safqa/ui';
import { useApp } from '@/lib/store';

export const Route = createFileRoute("/admin/preview")({ head: () => seo("معاينة شكل التطبيق", "شاهد شكل صفحات العميل والمكتب كما تظهر على الجوال."), component: Preview });
const CLIENT = [['/welcome','شاشة الترحيب'],['/choose-role','نوع الحساب'],['/auth/phone','الدخول'],['/auth/verify','رمز التحقق'],['/auth/complete','استكمال البيانات'],['/home','رئيسية العميل'],['/requests','طلباتي'],['/requests/new/type','الغرض والنوع'],['/requests/new/location','الموقع'],['/requests/new/specs','الميزانية والمواصفات'],['/requests/new/details','تفاصيل إضافية'],['/requests/new/review','مراجعة الطلب'],['/requests/new/success?id=SF-1024','تأكيد الطلب'],['/requests/SF-1024','تفاصيل الطلب'],['/requests/SF-1024/compare','مقارنة العروض'],['/offers/of-1','تفاصيل العرض'],['/offers/of-1/report','الإبلاغ عن العرض'],['/offices/aldiyar','ملف المكتب العام'],['/messages','الرسائل'],['/messages/t-1','المحادثة'],['/notifications','الإشعارات'],['/account','حسابي'],['/account/edit','تعديل البيانات'],['/account/privacy','الخصوصية والإشعارات'],['/support','الدعم والمساعدة'],['/support/new','تذكرة جديدة'],['/help/faq','الأسئلة الشائعة'],['/about','من نحن'],['/legal','الشروط والخصوصية'],['/contract','التعاقد مع صفقة'],['/partner','تسجيل مكتب']];
const OFFICE = [['/office/home','لوحة المكتب'],['/office/setup/profile','ملف المكتب'],['/office/setup/documents','مستندات المكتب'],['/office/setup/coverage','نطاق الخدمة'],['/office/verification','حالة التحقق'],['/office/subscription','الاشتراك'],['/office/requests','الطلبات المتاحة'],['/office/requests/SF-1024','تفاصيل الطلب'],['/office/requests/SF-1024/offer','تقديم عرض'],['/office/offers','عروضي'],['/office/offers/review','مراجعة العرض'],['/office/properties','عقاراتي'],['/office/properties/new','إضافة عقار'],['/office/team','فريق المكتب'],['/office/tasks','مهام المكتب'],['/messages','الرسائل'],['/account','حسابي'],['/support','الدعم والمساعدة'],['/contract','التعاقد مع صفقة']];
function Preview() {
  const app = useApp(); const prefs = useUiPrefs();
  const [role, setRole] = useState<'client' | 'office'>('office');
  const [selected, setSelected] = useState('/office/home');
  const [w, setW] = useState(390);
  const screens = role === 'office' ? OFFICE : CLIENT;
  const label = screens.find(([path]) => path === selected)?.[1] ?? 'معاينة الشكل';
  const url = `${selected}${selected.includes('?') ? '&' : '?'}designPreview=1&previewRole=${role}&previewLang=${prefs.lang}&previewTheme=${prefs.theme}`;
  return (
    <AdminShell title="معاينة الشكل" actions={<select value={w} onChange={(e) => setW(+e.target.value)} className="h-10 rounded-[10px] border bg-card px-2 text-sm" aria-label="حجم الجهاز"><option value={360}>جوال صغير</option><option value={390}>آيفون</option><option value={430}>جوال كبير</option><option value={768}>تابلت</option></select>}>
      <div className="flex items-center gap-4"><div className="max-w-sm flex-1"><Segmented value={role} onChange={value => { setRole(value); setSelected(value === 'office' ? '/office/home' : '/home'); }} options={[{id:'client',label:'العميل'},{id:'office',label:'المكتب'}]} /></div><LanguagePicker /><DemoTag /></div>
      <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
        <nav aria-label="صفحات المعاينة" className="flex max-h-80 flex-wrap gap-1 overflow-y-auto lg:max-h-[760px] lg:flex-col">{screens.map(([path, name]) => <a href="#preview-screen" key={path} aria-current={selected === path ? 'page' : undefined} onClick={e => { e.preventDefault(); setSelected(path ?? '/home'); }} className={`rounded-lg px-3 py-2 text-sm ${selected === path ? 'bg-accent font-bold text-accent-foreground' : 'text-muted-foreground hover:bg-muted'}`}>{name}</a>)}</nav>
        <figure id="preview-screen" className="min-w-0 space-y-3"><figcaption className="font-bold">{label}</figcaption><div className="overflow-x-auto pb-4">
          {app.ready && app.role === 'admin' && <iframe key={url} title={label} src={url} sandbox="allow-scripts allow-same-origin" tabIndex={-1} style={{ width: w, height: 760 }} className="pointer-events-none rounded-[28px] border-8 border-ink bg-background shadow-xl" />}
        </div></figure>
      </div>
    </AdminShell>
  );
}

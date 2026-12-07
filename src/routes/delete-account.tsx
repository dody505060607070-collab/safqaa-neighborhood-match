import { createFileRoute } from '@tanstack/react-router';
import { Body, LinkBtn, Logo, MobileFrame, TopBar } from '@/components/safqa/ui';
import { SUPPORT_WHATSAPP } from '@/lib/app-links';
import { seo } from '@/lib/seo';
import { useT } from '@/lib/prefs';

export const Route = createFileRoute('/delete-account')({ head: () => seo('حذف حساب صفقة', 'طريقة حذف حساب صفقة SAFQA وبياناته، أو طلب الحذف من الدعم دون التطبيق.', '/delete-account'), component: DeleteAccount });
function DeleteAccount() {
  const t = useT();
  return <MobileFrame><TopBar title="حذف حساب صفقة" backTo="/legal" /><Body className="space-y-6 py-5">
    <div className="flex items-center gap-4"><Logo size="sm" /><h2 className="text-xl font-bold">صفقة SAFQA</h2></div>
    <section className="space-y-3"><h2 className="text-lg font-bold">الحذف من داخل التطبيق</h2><p>الحساب ← الخصوصية ← حذف الحساب</p><p className="text-sm leading-relaxed">سجّل الدخول برقمك، واختر حذف الحساب، ثم اكتب حذف للتأكيد. الحذف نهائي ولا يمكن التراجع عنه.</p></section>
    <section className="space-y-3 border-t pt-5"><h2 className="text-lg font-bold">طلب الحذف بدون التطبيق</h2><p className="text-sm leading-relaxed">أرسل طلب حذف الحساب إلى الدعم مع رقم الجوال المرتبط بحسابك. نؤكد ملكية الرقم قبل تنفيذ الحذف؛ لا ترسل رمز الدخول في رسالتك.</p><LinkBtn to="/contact" variant="outline">طلب الحذف عبر الدعم</LinkBtn>
      {SUPPORT_WHATSAPP && <a className="block text-primary underline" href={`https://wa.me/${SUPPORT_WHATSAPP.replace(/\D/g, '')}?text=${encodeURIComponent(t('أريد طلب حذف حسابي في صفقة. يرجى تأكيد ملكية رقم الجوال قبل الحذف.'))}`} target="_blank" rel="noopener noreferrer">{t('طلب الحذف عبر واتساب الدعم')}</a>}
    </section>
    <section className="space-y-3 border-t pt-5"><h2 className="text-lg font-bold">البيانات التي تُحذف</h2><p className="text-sm leading-relaxed">الحساب ورقم الجوال والطلبات والعروض والرسائل والمرفقات وملف المكتب ورموز إشعارات الأجهزة.</p></section>
    <section className="space-y-3 border-t pt-5"><h2 className="text-lg font-bold">الاحتفاظ والنسخ الاحتياطية</h2><p className="text-sm leading-relaxed">قد تُحتفظ بالسجلات المطلوبة قانونًا طوال المدة التي يفرضها النظام فقط. تُزال بياناتك من النسخ الاحتياطية خلال 30 يومًا من الحذف.</p></section>
  </Body></MobileFrame>;
}
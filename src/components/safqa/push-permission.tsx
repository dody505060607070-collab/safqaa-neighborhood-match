import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { toast } from 'sonner';
import { Btn, Sheet } from './ui';
import { setState, useApp } from '@/lib/store';
import { enablePush, refreshPush, startPush } from '@/lib/push';
import { shouldOfferPush } from '@/lib/push-rules';
import { useT } from '@/lib/prefs';

export function PushPermission() {
  const app = useApp(); const t = useT();
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false);
  useEffect(() => { void startPush().catch(() => {}); }, []);
  useEffect(() => { if (app.cloudUser) void refreshPush().catch(() => {}); }, [app.cloudUser]);
  useEffect(() => {
    if (!Capacitor.isNativePlatform() || !app.cloudUser || !shouldOfferPush(app.role, app.requests.filter(r => !r.demo).length, app.office.status)) return;
    const key = `safqa-push-explained-${app.cloudUser}`;
    if (localStorage.getItem(key)) return;
    void import('@capacitor/push-notifications').then(async ({ PushNotifications }) => {
      const permission = await PushNotifications.checkPermissions();
      if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') { localStorage.setItem(key, '1'); setOpen(true); }
    }).catch(() => {});
  }, [app.cloudUser, app.role, app.requests.length, app.office.status]);
  return <Sheet open={open} onClose={() => { if (!busy) setOpen(false); }} title="خلك أول من يعرف">
    <p className="mb-5 text-sm leading-relaxed">ننبّهك بالعروض والرسائل الجديدة، وتقدر توقف الإشعارات في أي وقت.</p>
    <Btn loading={busy} onClick={async () => { setBusy(true); const result = await enablePush(); setBusy(false); setOpen(false); if (result === 'registered') setState(s => ({ prefs: { ...s.prefs, push: true } })); else if (result === 'error') toast.error(t('تعذّر تسجيل الجهاز للإشعارات، حاول مرة أخرى.')); }}>فعّل الإشعارات</Btn>
    <Btn variant="ghost" disabled={busy} onClick={() => setOpen(false)}>ليس الآن</Btn>
  </Sheet>;
}
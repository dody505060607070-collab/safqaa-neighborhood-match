import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
export const sendTaskNow = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator((x: { taskId: string }) => { if (!/^[\da-f-]{36}$/i.test(x.taskId)) throw new Error('مهمة غير صالحة'); return x; }).handler(async ({ data, context }) => {
  const role = await context.supabase.rpc('is_staff', { _uid: context.userId });
  if (role.error || !role.data) throw new Error('للإدارة فقط');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { dispatchTaskDeliveries } = await import('./task-delivery.server');
  return dispatchTaskDeliveries(supabaseAdmin, data.taskId);
});
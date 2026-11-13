import { loadWaCfg, waSendText } from './wa-server';
import { taskMessage } from './task-details';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
export async function dispatchTaskDeliveries(db: SupabaseClient<Database>, taskId?: string) {
  const cfg = await loadWaCfg(db);
  if (!cfg) return { state: 'not_configured', accepted: 0 };
  // A crashed send has an ambiguous outcome: retain for review, never blindly resend.
  const stale = await db.from('task_deliveries').update({ state: 'unknown', error: 'انقطع الاتصال أثناء الإرسال؛ تحقق قبل إعادة الإرسال' }).eq('state', 'sending').lt('next_attempt_at', new Date().toISOString());
  if (stale.error) throw new Error(stale.error.message);
  const { data, error } = await db.rpc('claim_task_deliveries', taskId ? { _task: taskId } : {});
  if (error) throw new Error(error.message);
  let accepted = 0;
  for (const row of data ?? []) {
    let sendStarted = false;
    try {
      const task = row.payload as unknown as { title: string; description: string; priority: string; due_at: string | null; status: string; links: string[]; attachment_paths: string[] };
      const urls: string[] = [];
      for (const path of task.attachment_paths ?? []) {
        const result = await db.storage.from('attachments').createSignedUrl(path, 900);
        if (result.error) throw new Error(result.error.message);
        if (result.data?.signedUrl) urls.push(result.data.signedUrl);
      }
      sendStarted = true;
      await waSendText(cfg, row.phone.replace(/\D/g, ''), taskMessage(task, urls));
      const saved = await db.from('task_deliveries').update({ state: 'accepted', accepted_at: new Date().toISOString(), error: null }).eq('id', row.id);
      if (saved.error) throw new Error(saved.error.message);
      accepted++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'تعذّر الإرسال';
      const ambiguous = sendStarted && (!msg.startsWith('WhatsApp ') || /^WhatsApp 5/.test(msg));
      const saved = await db.from('task_deliveries').update({ state: ambiguous ? 'unknown' : 'failed', error: msg, next_attempt_at: new Date(Date.now() + 60000 * row.attempts).toISOString() }).eq('id', row.id);
      if (saved.error) throw new Error(saved.error.message);
    }
  }
  return { state: 'processed', accepted };
}
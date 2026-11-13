export function taskDetails(input: { description?: string; priority?: string; links?: string[]; attachment_paths?: string[]; employee_id?: string | null }) {
  const links = (input.links ?? []).map(x => x.trim()).filter(Boolean);
  if (links.some(x => { try { return !['https:', 'http:'].includes(new URL(x).protocol); } catch { return true; } })) throw new Error('أدخل روابط http أو https صحيحة');
  return { description: input.description ?? '', priority: input.priority === 'urgent' ? 'urgent' : 'normal', links, attachment_paths: input.attachment_paths ?? [], employee_id: input.employee_id || null };
}
export function taskMessage(task: { title: string; description?: string; priority?: string; due_at?: string | null; status?: string; links?: string[] }, attachments: string[]) {
  return [`*${task.title}*`, task.description, task.priority === 'urgent' ? 'الأولوية: عاجلة' : 'الأولوية: عادية', task.due_at ? `الموعد: ${new Date(task.due_at).toLocaleString('ar-SA', { timeZone: 'Asia/Riyadh' })} (توقيت السعودية)` : '', `الحالة: ${task.status === 'done' ? 'مكتملة' : task.status === 'working' ? 'قيد العمل' : 'مفتوحة'}`, ...(task.links ?? []), ...attachments].filter(Boolean).join('\n');
}
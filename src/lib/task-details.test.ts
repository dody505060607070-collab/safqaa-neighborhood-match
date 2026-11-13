import { describe, it, expect } from 'vitest';
import { taskDetails, taskMessage } from './task-details';
describe('detailed administration tasks', () => {
  it('allows all optional task details to be omitted', () => { expect(taskDetails({})).toEqual({ description: '', priority: 'normal', links: [], attachment_paths: [], employee_id: null }); });
  it('preserves urgent priority', () => { expect(taskDetails({ priority: 'urgent' }).priority).toBe('urgent'); });
  it('preserves supplied links and attachments', () => { expect(taskDetails({ links: ['https://example.org/task'], attachment_paths: ['user/image.png'] }).links).toEqual(['https://example.org/task']); });
  it('includes all supplied details in employee message', () => { const text = taskMessage({ title: 'مراجعة', description: 'تفاصيل كاملة', priority: 'urgent', due_at: '2026-11-14T09:00:00Z', links: ['https://example.org/task'] }, ['https://example.org/file']); expect(text).toContain('تفاصيل كاملة'); expect(text).toContain('عاجلة'); expect(text).toContain('https://example.org/task'); expect(text).toContain('https://example.org/file'); expect(text).toContain('الموعد:'); });
  it('rejects executable links', () => { expect(() => taskDetails({ links: ['javascript:alert(1)'] })).toThrow(); });
});
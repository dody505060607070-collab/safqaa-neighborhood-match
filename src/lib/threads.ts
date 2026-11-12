import { getState, setState } from "./store";
export function ensureThread(officeId: string, requestId: string) {
  const s = getState();
  const t = s.threads.find((x) => x.officeId === officeId && x.requestId === requestId);
  if (t) return t.id;
  const id = `t-${Date.now()}`;
  setState((st) => ({ threads: [{ id, officeId, requestId, unread: 0, messages: [] }, ...st.threads] }));
  return id;
}

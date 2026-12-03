// Shared marketplace sync: requests, offers and chat messages live in shared
// tables (visibility enforced by RLS on the server). The store stays the single
// read/write surface for screens; this module mirrors it both ways.
import { supabase } from "@/integrations/supabase/client";
import { OFFICES, registerOffices, type Msg, type Offer, type Req, type Thread } from "./data";
import { changedOnly, getState, setState, subscribe, type AppState } from "./store";
import { officeHistoryAccess, trialEnd } from "./matching";
import { pageHidden } from "./visibility";
import { pairBlocked } from "./moderation-rules";

let uid: string | null = null;
let unsub: (() => void) | null = null;
let channel: ReturnType<typeof supabase.channel> | null = null;
let queue: Promise<void> = Promise.resolve();
let pullTimer: ReturnType<typeof setTimeout> | undefined;
let pushTimer: ReturnType<typeof setTimeout> | undefined;
let applying = false;
let refreshTimer: ReturnType<typeof setInterval> | undefined;
const synced = new Map<string, string>(); // key -> canonical json last confirmed by the server

const DEMO_OFFICES = new Set(OFFICES.map((o) => o.id));
const stable = (v: unknown): string => JSON.stringify(v, (_k, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, (x as Record<string, unknown>)[k]])) : x));
const reqJson = (r: Req) => { const { ownerId: _o, ...rest } = r; return stable(rest); };
const offerJson = (o: Offer) => { const { clientId: _c, officeId: _f, ...rest } = o; return stable(rest); };
const isDemoThread = (t: Thread) => DEMO_OFFICES.has(t.officeId);
const fmtTime = (iso: string) => new Intl.DateTimeFormat("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const enqueue = (fn: () => Promise<void>) => { queue = queue.then(fn).catch((e) => console.warn("market sync", e)); return queue; };
const apply = (fn: (s: AppState) => Partial<AppState>) => { applying = true; try { setState(fn); } finally { applying = false; } };

export async function saveRequest(req: Req): Promise<Req> {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) throw new Error("سجّل الدخول بحساب حقيقي لإرسال الطلب");
  const { ownerId: _owner, ...data } = req;
  const { data: saved, error } = await supabase.from("market_requests").upsert({
    id: req.id, client_id: auth.user.id, data: data as never, city: req.city,
    type: req.type, purpose: req.purpose, districts: req.districts,
    status: req.status, updated_at: new Date().toISOString(),
  }).select("*").single();
  if (error || !saved) throw new Error("تعذّر حفظ الطلب؛ مسودتك محفوظة، حاول مجددًا");
  const result = { ...(saved.data as unknown as Req), id: saved.id, ownerId: saved.client_id, demo: false };
  synced.set(`r:${result.id}`, reqJson(result));
  return result;
}

export async function saveOfficeProfile(office: AppState['office']) {
  const me = getState().cloudUser;
  if (!me) throw new Error('سجّل الدخول بحساب حقيقي لإرسال تسجيل المكتب');
  const { data, error } = await supabase.from('office_profiles').upsert({ user_id: me, name: office.name, city: office.city, cr: office.cr, fal: office.fal, phone: office.phone, coverage: office.coverage as never, types: office.types, purposes: office.purposes, docs: office.docs as never, status: office.status === 'none' ? 'pending' : office.status }).select('*').single();
  if (error || !data) throw new Error('تعذّر حفظ المكتب؛ بياناتك محفوظة، حاول مجددًا');
  apply(() => ({ office: { ...office, status: data.status as AppState['office']['status'] } }));
  await import('./cloud').then(m => m.savePersonalState());
  return data;
}

export async function createConversationReport(input: { requestId: string; officeId: string; reportedUserId: string; messageId?: string; reason: string }) {
  const me = getState().cloudUser;
  if (!me) throw new Error('سجّل الدخول لإرسال البلاغ');
  const reason = input.reason.trim();
  if (!reason) throw new Error('اكتب سبب البلاغ');
  if (input.reportedUserId === me) throw new Error('لا يمكنك الإبلاغ عن نفسك');
  const { data, error } = await supabase.from('conversation_reports').insert({
    request_id: input.requestId, office_id: input.officeId, reported_user_id: input.reportedUserId,
    message_id: input.messageId ?? null, reporter_id: me, reason,
  }).select('id').single();
  if (error || !data) throw new Error('تعذّر إرسال البلاغ؛ تأكد من أنك طرف في المحادثة');
  return data;
}

export async function blockMarketUser(blockedId: string) {
  const me = getState().cloudUser;
  if (!me) throw new Error('سجّل الدخول لاستخدام الحظر');
  if (!blockedId || blockedId === me) throw new Error('لا يمكنك حظر هذا الحساب');
  const { error } = await supabase.from('user_blocks').upsert({ blocker_id: me, blocked_id: blockedId }, { onConflict: 'blocker_id,blocked_id', ignoreDuplicates: true });
  if (error) throw new Error('تعذّر حفظ الحظر');
  setState((s) => ({ blockedUsers: [...new Set([...s.blockedUsers, blockedId])] }));
}

export async function unblockMarketUser(blockedId: string) {
  const me = getState().cloudUser;
  if (!me) throw new Error('سجّل الدخول لإدارة الحظر');
  const { error } = await supabase.from('user_blocks').delete().eq('blocker_id', me).eq('blocked_id', blockedId);
  if (error) throw new Error('تعذّر فك الحظر');
  setState((s) => ({ blockedUsers: s.blockedUsers.filter((id) => id !== blockedId) }));
}

async function readAll<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const rows: T[] = [];
  for (let from = 0; ; from += 200) {
    const result = await read(from, from + 199);
    if (result.error) return { data: null, error: result.error };
    rows.push(...(result.data ?? []));
    if ((result.data?.length ?? 0) < 200) return { data: rows, error: null };
  }
}

async function pull() {
  if (!uid) return;
  const me = uid;
  const [rq, of, ms, op, blocks] = await Promise.all([
    readAll((from, to) => supabase.from("market_requests").select("*").order("created_at", { ascending: false }).order("id").range(from, to)),
    readAll((from, to) => supabase.from("market_offers").select("*").order("created_at", { ascending: true }).order("id").range(from, to)),
    readAll((from, to) => supabase.from("market_messages").select("*").order("created_at", { ascending: true }).order("id").range(from, to)),
    supabase.from("office_profiles").select("*").eq("user_id", me).maybeSingle(),
    supabase.from("user_blocks").select("blocker_id,blocked_id").or(`blocker_id.eq.${me},blocked_id.eq.${me}`),
  ]);
  if (rq.error || of.error || ms.error) { console.warn("market pull", rq.error ?? of.error ?? ms.error); return; }
  if (blocks.error) console.warn("block list", blocks.error.message);
  const blockRows = blocks.data ?? [];
  const officeIds = [...new Set([...(of.data ?? []).map((o) => o.office_id), ...(ms.data ?? []).map((m) => m.office_id)].filter((x) => x !== me))];
  if (officeIds.length) {
    const { data: names } = await supabase.rpc("office_names", { _ids: officeIds });
    registerOffices((names ?? []).map((n) => ({ id: n.user_id, name: n.name || "مكتب عقاري", city: n.city, verified: !!n.approved, since: "", about: "" })));
  }
  let ent: string | null = null;
  let subEnd: string | null = null;
  if (op.data) {
    const [{ data }, sub] = await Promise.all([
      supabase.rpc("office_entitlement", { _uid: me }),
      // The owner-set period (trial or paid) decides when access ends.
      supabase.from("subscriptions").select("ends_at").eq("office_user_id", me).eq("lifecycle", "active").order("ends_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    ent = (data as string | null) ?? null; subEnd = sub.data?.ends_at ?? null;
  }

  const cloudReqs: Req[] = (rq.data ?? []).map((r) => ({ ...(r.data as unknown as Req), id: r.id, status: r.status as Req["status"], ownerId: r.client_id, demo: false }));
  const cloudOffers: Offer[] = (of.data ?? []).map((o) => ({ ...(o.data as unknown as Offer), id: o.id, requestId: o.request_id, officeId: o.office_id === me ? "me" : o.office_id, status: o.status as Offer["status"], ...(o.client_id ? { clientId: o.client_id } : {}), demo: false }));
  for (const r of cloudReqs) if (r.ownerId === me) synced.set(`r:${r.id}`, reqJson(r));
  for (const o of cloudOffers) synced.set(`o:${o.id}`, offerJson(o));

  const groups = new Map<string, { requestId: string; officeId: string; msgs: Msg[] }>();
  for (const m of ms.data ?? []) {
    const officeId = m.office_id === me ? "me" : m.office_id;
    const key = `${m.request_id}|${officeId}`;
    const g = groups.get(key) ?? { requestId: m.request_id, officeId, msgs: [] };
    g.msgs.push({ from: m.sender_id === me ? "me" : "them", text: m.body, at: fmtTime(m.created_at), ...(m.offer_id ? { offerId: m.offer_id } : {}), sid: m.id, attachments: Array.isArray(m.attachments) ? m.attachments.filter((a): a is string => typeof a === "string") : [] });
    groups.set(key, g);
  }

  apply((s) => {
    const cloudReqIds = new Set(cloudReqs.map((r) => r.id));
    const requests = [...cloudReqs, ...s.requests.filter((r) => r.demo || (!cloudReqIds.has(r.id) && !synced.has(`r:${r.id}`) && !r.ownerId))];
    const cloudOfferIds = new Set(cloudOffers.map((o) => o.id));
    const offers = [...cloudOffers, ...s.offers.filter((o) => o.demo || (!cloudOfferIds.has(o.id) && !synced.has(`o:${o.id}`) && o.officeId === "me"))];
    const threads: Thread[] = s.threads.filter(isDemoThread);
    const used = new Set<string>();
    for (const t of s.threads.filter((x) => !isDemoThread(x))) {
      const key = `${t.requestId}|${t.officeId}`;
      const g = groups.get(key); used.add(key);
      if (!g && op.data && !officeHistoryAccess(op.data.status as AppState['office']['status'] & Parameters<typeof officeHistoryAccess>[0]) && t.officeId === 'me') continue;
      const pending = t.messages.filter((m) => !m.sid);
      const server = g?.msgs ?? [];
      const known = new Set(t.messages.filter((m) => m.sid).map((m) => m.sid));
      const fresh = server.filter((m) => m.from === "them" && !known.has(m.sid)).length;
      threads.push({ ...t, messages: [...server, ...pending], unread: t.unread + fresh });
    }
    for (const [key, g] of groups) if (!used.has(key)) threads.unshift({ id: `c-${g.requestId}-${g.officeId}`, requestId: g.requestId, officeId: g.officeId, unread: g.msgs.filter((m) => m.from === "them").length, messages: g.msgs });
    const office = op.data
      ? { ...s.office, name: op.data.name, city: op.data.city, phone: op.data.phone, cr: op.data.cr, fal: op.data.fal, coverage: op.data.coverage as unknown as AppState["office"]["coverage"], types: op.data.types, purposes: op.data.purposes, docs: op.data.docs as Record<string, string>, status: op.data.status as AppState["office"]["status"], trialEndsAt: subEnd ?? (op.data.approved_at ? trialEnd(op.data.approved_at) : null), entitlement: (ent === "active" ? "active" : ent === "trial_active" ? "trial_active" : "expired") as AppState["office"]["entitlement"] }
      : s.office;
    const revoked = op.data && !officeHistoryAccess(op.data.status as Parameters<typeof officeHistoryAccess>[0]);
    return changedOnly({
      requests, offers: revoked ? offers.filter(o => o.officeId !== 'me') : offers, threads, office,
      ...(!blocks.error ? {
        blockedUsers: blockRows.filter((b) => b.blocker_id === me).map((b) => b.blocked_id),
        blockedByUsers: blockRows.filter((b) => b.blocked_id === me).map((b) => b.blocker_id),
      } : {}),
      ...(op.data && s.role === 'client' ? { role: 'office' as const } : {}),
    }, s);
  });
}

async function push() {
  if (!uid) return;
  const me = uid;
  const s = getState();
  const blocks = [
    ...s.blockedUsers.map((id) => ({ blocker_id: me, blocked_id: id })),
    ...s.blockedByUsers.map((id) => ({ blocker_id: id, blocked_id: me })),
  ];
  for (const r of s.requests) {
    if (r.demo || (r.ownerId && r.ownerId !== me)) continue;
    const j = reqJson(r); const key = `r:${r.id}`;
    if (synced.get(key) === j) continue;
    const { ownerId: _o, ...data } = r;
    const { error } = await supabase.from("market_requests").upsert({ id: r.id, client_id: me, data: data as never, city: r.city, type: r.type, purpose: r.purpose, districts: r.districts, status: r.status, updated_at: new Date().toISOString() });
    if (error) console.warn("request sync", error.message); else synced.set(key, j);
  }
  for (const o of s.offers) {
    if (o.demo) continue;
    const j = offerJson(o); const key = `o:${o.id}`;
    if (synced.get(key) === j) continue;
    if (o.officeId === "me") {
      const recipient = o.clientId ?? s.requests.find((r) => r.id === o.requestId)?.ownerId;
      if (recipient && pairBlocked(blocks, me, recipient)) continue;
      const { clientId: _c, officeId: _f, ...data } = o;
      const { error } = await supabase.from("market_offers").upsert({ id: o.id, request_id: o.requestId, office_id: me, data: data as never, status: o.status, updated_at: new Date().toISOString() });
      if (error) console.warn("offer sync", error.message); else synced.set(key, j);
    } else if (synced.has(key)) {
      const { error } = await supabase.from("market_offers").update({ status: o.status }).eq("id", o.id);
      if (error) console.warn("offer status sync", error.message); else synced.set(key, j);
    }
  }
  for (const t of s.threads) {
    if (isDemoThread(t)) continue;
    const recipient = t.officeId === "me" ? s.requests.find((r) => r.id === t.requestId)?.ownerId : t.officeId;
    if (recipient && pairBlocked(blocks, me, recipient)) continue;
    for (let i = 0; i < t.messages.length; i++) {
      const m = t.messages[i];
      if (!m) continue;
      if (m.sid || m.from !== "me" || (!m.text && !m.offerId && !m.attachments?.length)) continue;
      const { data, error } = await supabase.from("market_messages").insert({ request_id: t.requestId, office_id: t.officeId === "me" ? me : t.officeId, body: m.text, attachments: m.attachments ?? [], offer_id: m.offerId ?? null }).select("id").single();
      if (error) { console.warn("message sync", error.message); continue; }
      apply((st) => ({ threads: st.threads.map((x) => (x.id === t.id ? { ...x, messages: x.messages.map((y, k) => (k === i ? { ...y, sid: data.id } : y)) } : x)) }));
    }
  }
  if (s.office.status !== "none" && s.office.name) {
    const o = s.office;
    const payload = { user_id: me, name: o.name, city: o.city, cr: o.cr, fal: o.fal, phone: o.phone, coverage: o.coverage as never, types: o.types, purposes: o.purposes, docs: o.docs as never, status: o.status };
    const j = stable({ ...payload, status: o.status === "pending" ? "pending" : "" }); const key = "office";
    if (synced.get(key) !== j) {
      const { error } = await supabase.from("office_profiles").upsert(payload);
      if (error) console.warn("office sync", error.message); else synced.set(key, j);
    }
  }
}

const schedulePull = () => { clearTimeout(pullTimer); pullTimer = setTimeout(() => void enqueue(pull), 300); };

export function startMarket(id: string) {
  if (uid === id) return;
  stopMarket();
  uid = id;
  refreshTimer = setInterval(() => { if (!pageHidden()) schedulePull(); }, 30000);
  void enqueue(async () => { await pull(); await push(); await pull(); });
  unsub = subscribe(() => { if (applying || !uid) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => void enqueue(push), 400); });
  channel = supabase.channel(`market-${id}-${Math.random().toString(36).slice(2)}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "market_requests" }, schedulePull)
    .on("postgres_changes", { event: "*", schema: "public", table: "market_offers" }, schedulePull)
    .on("postgres_changes", { event: "*", schema: "public", table: "market_messages" }, schedulePull)
    .on("postgres_changes", { event: "*", schema: "public", table: "user_blocks" }, schedulePull)
    .on("postgres_changes", { event: "*", schema: "public", table: "office_profiles", filter: `user_id=eq.${id}` }, schedulePull)
    .subscribe();
}
export function stopMarket() {
  clearTimeout(pullTimer); clearTimeout(pushTimer);
  clearInterval(refreshTimer); refreshTimer = undefined;
  uid = null; synced.clear(); unsub?.(); unsub = null;
  if (channel) { void supabase.removeChannel(channel); channel = null; }
}

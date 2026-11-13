// Server-only WhatsApp (Evolution API / WAHA) helpers. Credentials come from project secrets
// (WA_API_URL, WA_INSTANCE, WA_API_KEY, optional WA_PROVIDER), falling back to the admin-only whatsapp_config row.
export type WaCfg = { provider: string; api_url: string; instance: string; api_key: string };

export async function loadWaCfg(db: any): Promise<WaCfg | null> {
  const url = process.env["WA_API_URL"], inst = process.env["WA_INSTANCE"], key = process.env["WA_API_KEY"];
  if (url && inst && key) return { provider: (process.env["WA_PROVIDER"] || "evolution").toLowerCase(), api_url: url.trim().replace(/\/$/, ""), instance: inst.trim(), api_key: key.trim() };
  const { data } = await db.from("whatsapp_config").select("provider, api_url, instance, api_key").eq("id", 1).maybeSingle();
  return data?.api_url && data?.api_key ? (data as WaCfg) : null;
}

const hdr = (c: WaCfg, json = false): Record<string, string> => ({ ...(json ? { "Content-Type": "application/json" } : {}), ...(c.provider === "evolution" ? { apikey: c.api_key } : { "X-Api-Key": c.api_key, Accept: "application/json" }) });
const inst = (c: WaCfg) => encodeURIComponent(c.instance);

export async function waSendText(c: WaCfg, digits: string, text: string) {
  const isEvo = c.provider === "evolution";
  const url = isEvo ? `${c.api_url}/message/sendText/${inst(c)}` : `${c.api_url}/api/sendText`;
  const body = isEvo ? { number: digits, text } : { session: c.instance, chatId: `${digits}@c.us`, text };
  const res = await fetch(url, { method: "POST", headers: hdr(c, true), body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  if (!res.ok) { const t = await res.text(); console.error(`WhatsApp send failed [${res.status}]: ${t.slice(0, 300)}`); throw new Error(`WhatsApp ${res.status}: ${t.slice(0, 150)}`); }
}

export async function waStatus(c: WaCfg): Promise<{ connected: boolean; number: string | null; state: string | null }> {
  const isEvo = c.provider === "evolution";
  if (isEvo) {
    const r = await fetch(`${c.api_url}/instance/connectionState/${inst(c)}`, { headers: hdr(c), signal: AbortSignal.timeout(10000) });
    const j: any = await r.json().catch(() => ({}));
    const state = j.instance?.state ?? j.state ?? null;
    let number: string | null = null;
    if (state === "open") {
      const f = await fetch(`${c.api_url}/instance/fetchInstances?instanceName=${inst(c)}`, { headers: hdr(c), signal: AbortSignal.timeout(10000) });
      const fj: any = await f.json().catch(() => null);
      const it = Array.isArray(fj) ? fj[0] : fj;
      const owner = it?.ownerJid ?? it?.instance?.owner ?? it?.owner ?? null;
      number = owner ? (String(owner).split(/[@:]/)[0] ?? null) : null;
    }
    return { connected: state === "open", number, state };
  }
  const r = await fetch(`${c.api_url}/api/sessions/${inst(c)}`, { headers: hdr(c), signal: AbortSignal.timeout(10000) });
  const j: any = await r.json().catch(() => ({}));
  const id = j.me?.id ? (String(j.me.id).split("@")[0] ?? null) : null;
  return { connected: j.status === "WORKING", number: id, state: j.status ?? null };
}

export async function waQr(c: WaCfg): Promise<{ qr: string | null; error: string | null }> {
  const isEvo = c.provider === "evolution";
  const url = isEvo ? `${c.api_url}/instance/connect/${inst(c)}` : `${c.api_url}/api/${inst(c)}/auth/qr?format=image`;
  const res = await fetch(url, { headers: hdr(c), signal: AbortSignal.timeout(10000) });
  const text = await res.text();
  if (!res.ok) return { qr: null, error: `رد الخادم ${res.status}: ${text.slice(0, 200)}` };
  let j: any = {}; try { j = JSON.parse(text); } catch { /* ignore */ }
  let qr: string | null = j.base64 ?? j.qrcode?.base64 ?? (j.data ? `data:${j.mimetype ?? "image/png"};base64,${j.data}` : null);
  if (qr && !qr.startsWith("data:")) qr = `data:image/png;base64,${qr}`;
  return { qr, error: qr ? null : "لم يُرجع الخادم رمز QR — قد يكون الرقم مربوطًا بالفعل" };
}

export async function waLogout(c: WaCfg) {
  const isEvo = c.provider === "evolution";
  const res = await fetch(isEvo ? `${c.api_url}/instance/logout/${inst(c)}` : `${c.api_url}/api/sessions/${inst(c)}/logout`, { method: isEvo ? "DELETE" : "POST", headers: hdr(c), signal: AbortSignal.timeout(10000) });
  if (!res.ok) { const t = await res.text(); throw new Error(`تعذّر الفصل (${res.status}): ${t.slice(0, 150)}`); }
}

/** Normalize a Saudi mobile number (Arabic or Latin digits, 05/5/966/+966/00966) to E.164 (+9665XXXXXXXX), or null if invalid. */
export function toSaudiE164(input: string): string | null {
  const latin = input.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  let n = latin.replace(/[\s\-().]/g, "");
  if (n.startsWith("+")) n = n.slice(1);
  if (n.startsWith("00")) n = n.slice(2);
  if (n.startsWith("966")) n = n.slice(3);
  if (n.startsWith("0")) n = n.slice(1);
  return /^5\d{8}$/.test(n) ? `+966${n}` : null;
}

export const COUNTRIES = [
  { cc: "966", label: "🇸🇦 +966", name: "السعودية" },
  { cc: "20", label: "🇪🇬 +20", name: "مصر" },
  { cc: "971", label: "🇦🇪 +971", name: "الإمارات" },
  { cc: "965", label: "🇰🇼 +965", name: "الكويت" },
  { cc: "974", label: "🇶🇦 +974", name: "قطر" },
  { cc: "973", label: "🇧🇭 +973", name: "البحرين" },
  { cc: "968", label: "🇴🇲 +968", name: "عُمان" },
  { cc: "962", label: "🇯🇴 +962", name: "الأردن" },
] as const;

/** Normalize any mobile number to E.164. Saudi numbers must be valid mobiles; `+CC…`/`00CC…` input overrides `cc`. */
export function toE164(input: string, cc = "966"): string | null {
  const latin = input.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  let n = latin.replace(/[\s\-().]/g, "");
  let full: string;
  if (n.startsWith("+") || n.startsWith("00")) full = n.replace(/^\+|^00/, "");
  else { if (cc === "966") return toSaudiE164(n); n = n.replace(/^0+/, ""); full = n.startsWith(cc) && n.length > cc.length + 7 ? n : cc + n; }
  if (!/^\d+$/.test(full)) return null;
  if (full.startsWith("966")) return toSaudiE164(full);
  if (full.startsWith("20")) return /^201[0125]\d{8}$/.test(full) ? `+${full}` : null;
  return /^[1-9]\d{7,14}$/.test(full) ? `+${full}` : null;
}

/** Display form of a stored phone: Saudi numbers are stored as 9 national digits, others as +E.164. */
export const phoneDisplay = (p: string | null | undefined) => (!p ? "" : p.startsWith("+") ? p : `+966 ${p}`);

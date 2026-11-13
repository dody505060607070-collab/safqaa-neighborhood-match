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

const nf = new Intl.NumberFormat("en-US");
export const num = (n: number) => nf.format(n);
export type Period = "yearly" | "monthly" | "once";
export const periodLabel = (p: Period) => (p === "yearly" ? "سنويًا" : p === "monthly" ? "شهريًا" : "");
export const price = (n: number, p: Period = "once") => `${nf.format(n)} ريال${p === "once" ? "" : " " + periodLabel(p)}`;
export const range = (a: number, b: number, p: Period = "once") =>
  `${nf.format(Math.min(a, b))} – ${nf.format(Math.max(a, b))} ريال${p === "once" ? "" : " " + periodLabel(p)}`;
export const dateAr = (iso: string) =>
  new Intl.DateTimeFormat("ar-SA-u-nu-latn-ca-gregory", { day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
export const initials = (name: string) =>
  name.replace(/^(مكتب|شركة)\s+/, "").split(/\s+/).slice(0, 2).map((w) => w.replace(/^ال/, "")[0] ?? "").join(" ");

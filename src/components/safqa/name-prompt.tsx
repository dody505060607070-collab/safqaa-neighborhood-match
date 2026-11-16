import { useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { setState, useApp } from "@/lib/store";
import { useT } from "@/lib/prefs";

/** Signed-in accounts without a name are asked for their own name instead of showing someone else's. */
export function NamePrompt() {
  const app = useApp();
  const t = useT();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [name, setName] = useState("");
  const [err, setErr] = useState(false);
  const skip = path === "/" || path.startsWith("/auth") || path.startsWith("/welcome") || path.startsWith("/legal");
  if (!app.ready || !app.verified || !app.cloudUser || app.name.trim() || skip) return null;
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, " ").slice(0, 80);
    if (n.length < 2) return setErr(true);
    setState(() => ({ name: n }));
  };
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="name-prompt-title">
      <form onSubmit={save} className="w-full max-w-sm space-y-4 rounded-[28px] border border-gold/30 bg-card p-6 text-card-foreground shadow-xl">
        <h2 id="name-prompt-title" className="text-xl font-bold">{t("ما اسمك؟")}</h2>
        <p className="text-sm text-muted-foreground">{t("اكتب اسمك ليظهر في حسابك وعند تواصلك مع المكاتب")}</p>
        <label className="block space-y-1.5">
          <span className="text-sm font-semibold">{t("الاسم")}</span>
          <input autoFocus autoComplete="name" value={name} maxLength={80} onChange={(e) => { setName(e.target.value); setErr(false); }}
            className="h-14 w-full rounded-[22px] border bg-background px-4 text-lg outline-none focus:border-gold" data-user-content />
        </label>
        {err && <p className="text-sm text-destructive">{t("أدخل اسمك")}</p>}
        <button type="submit" className="h-14 w-full rounded-full bg-primary font-bold text-primary-foreground transition active:scale-[.98]">{t("حفظ")}</button>
      </form>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { useT } from "@/lib/prefs";
import { Logo } from "./ui";

const KEY = "safqa-greet";
const SHOW_MS = 1500;
const OUT_MS = 380;

/** Call right after a successful sign-in: a short hello shows once over the next screen. */
export function greetAfterSignIn() {
  try { sessionStorage.setItem(KEY, "1"); } catch { /* Storage is optional. */ }
  window.dispatchEvent(new Event(KEY));
}

export function SignInGreeting() {
  const { name } = useApp();
  const t = useT();
  const [phase, setPhase] = useState<"in" | "out" | null>(null);
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      try { if (sessionStorage.getItem(KEY) !== "1") return; sessionStorage.removeItem(KEY); } catch { return; }
      setPhase("in");
      timers.push(setTimeout(() => setPhase("out"), SHOW_MS), setTimeout(() => setPhase(null), SHOW_MS + OUT_MS));
    };
    run();
    window.addEventListener(KEY, run);
    return () => { window.removeEventListener(KEY, run); timers.forEach(clearTimeout); };
  }, []);
  if (!phase) return null;
  const first = name?.trim().split(/\s+/)[0];
  return (
    <div className="safqa-greet" data-out={phase === "out"} role="status" aria-live="polite">
      <div className="safqa-greet-card">
        <Logo size="sm" />
        <p className="safqa-greet-text">{t("مرحبًا")}{first ? <>، <span data-user-content className="text-gold">{first}</span></> : null}</p>
        <span className="safqa-greet-line" aria-hidden />
      </div>
    </div>
  );
}

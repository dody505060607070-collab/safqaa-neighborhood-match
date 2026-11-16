import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { BackButton, Btn, Logo, MobileFrame, Steps } from "./ui";
import { LanguagePicker } from "./language-picker";
import { useT, useTn } from '@/lib/prefs';

/**
 * Request wizard: a compact pinned header (back, logo, centered 1-2-3 steps) and a
 * pinned "next" button, with the step content sized to fit one phone screen.
 */
export function WizardShell({ step, title, back, next, nextLabel = "التالي", onNext, children }: { step: number; title: string; sub?: string; back: string; next?: string; nextLabel?: string; onNext?: () => boolean | void; children: ReactNode }) {
  const nav = useNavigate();
  const t = useT();
  const tn = useTn();
  return (
    <MobileFrame>
      <div className="flex h-dvh flex-col">
        <header className="z-20 shrink-0 border-b border-gold/20 bg-background/95 backdrop-blur">
          <div className="flex h-14 items-center gap-1 px-2">
            <BackButton to={back} />
            <h1 className="min-w-0 flex-1 truncate text-base font-bold">{t(title)}</h1>
            <LanguagePicker />
            <Logo size="sm" variant="mark" />
          </div>
          <Steps step={step} total={3} />
        </header>
        <main className="wizard-body min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-3">{tn(children)}</main>
        <div className="z-10 shrink-0 border-t bg-background/95 px-5 pt-2.5 backdrop-blur safe-bottom">
          <Btn onClick={() => { if (onNext && onNext() === false) return; if (next) nav({ to: next }); }}>{nextLabel}</Btn>
          <p className="py-1.5 text-center text-[11px] text-muted-foreground">{t("يُحفظ طلبك كمسودة تلقائيًا")}</p>
        </div>
      </div>
    </MobileFrame>
  );
}

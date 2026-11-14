import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Body, Btn, Footer, Logo, MobileFrame, Steps, TopBar } from "./ui";
import { Words } from "./motion";
import { useT } from '@/lib/prefs';

export function WizardShell({ step, title, sub, back, next, nextLabel = "التالي", onNext, children }: { step: number; title: string; sub?: string; back: string; next?: string; nextLabel?: string; onNext?: () => boolean | void; children: ReactNode }) {
  const nav = useNavigate();
  const t = useT();
  return (
    <MobileFrame>
      <TopBar backTo={back} actions={<div className="me-auto ms-2"><Logo size="sm" /></div>} />
      <Steps step={step} total={3} />
      <div className="px-6 pb-4 pt-4 text-center"><h2 className="text-[24px] font-bold"><Words key={t(title)} text={t(title)} delay={100} /></h2>{sub && <p className="anim-fade-up mt-1 text-sm text-muted-foreground [animation-delay:300ms]">{t(sub)}</p>}</div>
      <Body>{children}</Body>
      <Footer>
        <Btn onClick={() => { if (onNext && onNext() === false) return; if (next) nav({ to: next }); }}>{nextLabel}</Btn>
        <p className="text-center text-xs text-muted-foreground">يُحفظ طلبك كمسودة تلقائيًا</p>
      </Footer>
    </MobileFrame>
  );
}

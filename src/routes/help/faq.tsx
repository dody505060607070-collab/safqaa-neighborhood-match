import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, Search } from "lucide-react";
import { useState } from "react";
import { Body, Empty, MobileFrame, Section, TopBar } from "@/components/safqa/ui";
import { FAQ } from "@/lib/data";
import { seo } from "@/lib/seo";
import { useT } from '@/lib/prefs';
import { searchText } from '@/lib/admin-rules';

export const Route = createFileRoute("/help/faq")({ head: () => seo("الأسئلة الشائعة", "إجابات عن أكثر الأسئلة شيوعًا.", "/help/faq"), component: Faq });
function Faq() {
  const t=useT();
  const [q, setQ] = useState("");
  const secs = FAQ.map((s) => ({ ...s, items: s.items.filter(([a, b]) => searchText([a,b,t(a),t(b)],q)) })).filter((s) => s.items.length);
  return (
    <MobileFrame>
      <TopBar title="الأسئلة الشائعة" />
      <Body>
        <div className="flex h-12 items-center gap-2 rounded-[22px] border bg-card px-4"><Search className="size-5 text-muted-foreground" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في الأسئلة" aria-label="بحث" className="flex-1 bg-transparent outline-none" /></div>
        {secs.length === 0 ? <Empty title="لا توجد نتائج" /> : secs.map((s) => (
          <Section key={s.section} title={s.section}>
            {s.items.map(([a, b]) => <details key={a} className="group rounded-[26px] border bg-card p-4"><summary className="flex cursor-pointer list-none items-center justify-between font-semibold">{a}<ChevronDown className="size-5 transition group-open:rotate-180" /></summary><p className="mt-2 text-sm text-muted-foreground">{b}</p></details>)}
          </Section>))}
      </Body>
    </MobileFrame>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { Heart, Plus } from "lucide-react";
import { useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { OfferRow, RequestCard } from "@/components/safqa/cards";
import { Body, BottomNav, Empty, LinkBtn, MobileFrame, PageHead, Section, Segmented } from "@/components/safqa/ui";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { paginate } from "@/lib/pagination";
import { Pagination } from "@/components/safqa/pagination";

export const Route = createFileRoute("/requests/")({ head: () => seo("طلباتي", "إدارة ومتابعة طلباتك العقارية."), component: () => <RequireAuth><MyRequests /></RequireAuth> });
function MyRequests() {
  const app = useApp();
  const [tab, setTab] = useState<"active" | "done" | "draft">("active");
  const [page, setPage] = useState(1);
  const hasDraft = !!(app.draft.purpose || app.draft.city);
  const list = app.requests.filter((r) => (tab === "active" ? r.status === "active" : tab === "done" ? r.status === "closed" || r.status === "expired" : false));
  const favs = app.offers.filter((o) => app.favorites.includes(o.id));
  const result = paginate(list, page);
  return (
    <MobileFrame>
      <PageHead title="طلباتي" sub="إدارة ومتابعة طلباتك العقارية" />
      <Body>
        <Segmented value={tab} onChange={(v) => { setTab(v); setPage(1); }} options={[{ id: "active", label: "نشطة" }, { id: "done", label: "مكتملة" }, { id: "draft", label: "مسودات" }]} />
        {tab === "draft" ? (hasDraft ? <div className="rounded-[26px] border border-dashed border-gold bg-card p-4"><p className="font-bold">مسودة طلب {app.draft.city ? "في " + app.draft.city : ""}</p><p className="mb-3 text-sm text-muted-foreground">أكمل الطلب من حيث توقفت</p><LinkBtn to="/requests/new/review" variant="soft">استكمال المسودة</LinkBtn></div>
          : <Empty title="لا توجد مسودات" />) :
          list.length ? result.items.map((r) => <RequestCard key={r.id} r={r} offers={app.offers.filter((o) => o.requestId === r.id && o.status !== "withdrawn").length} />)
          : <Empty title={tab === "active" ? "لا توجد طلبات نشطة" : "لا توجد طلبات مكتملة"} action={<LinkBtn to="/requests/new/type">طلب جديد</LinkBtn>} />}
        {tab !== "draft" && <Pagination page={result.page} pages={result.pages} onChange={setPage} />}
        {favs.length > 0 && <Section title="العروض المفضلة" action={<Heart className="size-5 fill-gold text-gold" />}>{favs.map((o) => <OfferRow key={o.id} o={o} />)}</Section>}
      </Body>
      <div className="pointer-events-none sticky bottom-20 z-10 px-6 pb-3"><LinkBtn to="/requests/new/type" className="pointer-events-auto w-auto shadow-lg"><Plus className="size-5" />طلب جديد</LinkBtn></div>
      <BottomNav />
    </MobileFrame>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { Bookmark, MessageCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { OfficeGate, visibleRequests } from "@/components/safqa/office";
import { RequestCard } from "@/components/safqa/cards";
import { Body, BottomNav, Chip, Empty, MobileFrame, PageHead, Segmented } from "@/components/safqa/ui";
import { useCatalog } from "@/lib/data";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";
import { paginate } from "@/lib/pagination";
import { Pagination } from "@/components/safqa/pagination";

export const Route = createFileRoute("/office/requests/")({ head: () => seo("الطلبات المتاحة", "طلبات العملاء المطابقة لنطاق خدمتك."), component: () => <OfficeGate><OfficeRequests /></OfficeGate> });
function OfficeRequests() {
  const { types: TYPES } = useCatalog();
  const app = useApp();
  const [type, setType] = useState<string>("");
  const [saved, setSaved] = useState(false);
  const [page, setPage] = useState(1);
  const all = app.office.entitlement === "expired" ? [] : visibleRequests(app);
  const list = all.filter((r) => (!type || r.type === type) && (!saved || app.favorites.includes(r.id)));
  const result = paginate(list, page);
  const unread = app.threads.filter((th) => th.officeId === "me").reduce((n, th) => n + th.unread, 0);
  return (
    <MobileFrame>
      <PageHead title="الطلبات المتاحة" sub="طلبات عقارية من الباحثين في نطاق عملك" />
      <Body>
        <Link to="/messages" className="flex min-h-12 items-center gap-3 rounded-full border border-gold/30 bg-card px-5 text-sm"><MessageCircle className="size-5 text-gold" /><span className="flex-1">محادثاتي مع أصحاب الطلبات</span>{unread > 0 && <span className="grid min-w-6 place-items-center rounded-full bg-primary px-2 text-xs font-bold text-primary-foreground">{unread}</span>}</Link>
        <Segmented value={saved ? "saved" : "new"} onChange={(v) => setSaved(v === "saved")} options={[{ id: "new", label: `جديدة (${all.length})` }, { id: "saved", label: `محفوظة (${all.filter((r) => app.favorites.includes(r.id)).length})` }]} />
        <div className="flex gap-2 overflow-x-auto pb-1"><Chip active={!type} onClick={() => setType("")}>كل الأنواع</Chip>
          {TYPES.filter((t) => !app.office.types.length || app.office.types.includes(t.id)).map((t) => <Chip key={t.id} active={type === t.id} onClick={() => setType(type === t.id ? "" : t.id)}>{t.label}</Chip>)}</div>
        {list.length ? result.items.map((r) => (
          <div key={r.id} className="relative"><RequestCard r={r} offers={0} to="office" />
            <button aria-label={app.favorites.includes(r.id) ? "إلغاء الحفظ" : "حفظ الطلب"} onClick={() => setState((s) => ({ favorites: s.favorites.includes(r.id) ? s.favorites.filter((x) => x !== r.id) : [...s.favorites, r.id] }))} className="absolute bottom-2 end-12 grid size-11 place-items-center"><Bookmark className={`size-5 ${app.favorites.includes(r.id) ? "fill-gold text-gold" : ""}`} /></button></div>
        )) : <Empty title="لا توجد طلبات مطابقة" desc={app.office.entitlement === "expired" ? "انتهت الفترة التجريبية؛ لا تصلك طلبات جديدة." : "جرّب توسيع نطاق الخدمة أو إزالة الفلاتر"} />}
        <Pagination page={result.page} pages={result.pages} onChange={setPage} />
      </Body>
      <BottomNav kind="office" />
    </MobileFrame>
  );
}

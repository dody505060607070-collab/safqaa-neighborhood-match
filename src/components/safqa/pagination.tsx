import { ArrowLeft, ArrowRight } from "lucide-react";
import { Btn } from "./ui";
import { useT } from "@/lib/prefs";
export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  const t = useT();
  if (pages < 2) return null;
  return <nav aria-label={t('صفحات النتائج')} className="flex items-center justify-center gap-4">
    <Btn variant="outline" className="size-11 w-11 px-0" aria-label="الصفحة السابقة" disabled={page <= 1} onClick={() => onChange(page - 1)}><ArrowRight className="size-4 ltr:rotate-180" /></Btn>
    <span className="text-sm tabular-nums">{page} / {pages}</span>
    <Btn variant="outline" className="size-11 w-11 px-0" aria-label="الصفحة التالية" disabled={page >= pages} onClick={() => onChange(page + 1)}><ArrowLeft className="size-4 ltr:rotate-180" /></Btn>
  </nav>;
}
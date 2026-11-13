import { useState } from "react";
import { Download, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { Btn } from "./ui";
import { getAttachmentUrl } from "@/lib/store";
export function Attachments({ paths }: { paths?: string[] | undefined }) {
  const [busy, setBusy] = useState("");
  if (!paths?.length) return null;
  return <div className="space-y-2">{paths.map((path) => <Btn key={path} variant="outline" className="h-auto min-h-11 justify-start text-start text-sm" loading={busy === path} onClick={async () => {
    const tab = window.open("about:blank", "_blank"); if (tab) tab.opener = null;
    setBusy(path); try { const url = await getAttachmentUrl(path); if (tab) tab.location.href = url; else window.location.assign(url); } catch(e) { tab?.close(); toast.error(e instanceof Error ? e.message : "تعذّر فتح الملف"); } finally { setBusy(""); }
  }}><Paperclip className="size-4 shrink-0" /><span className="min-w-0 flex-1 break-all">{path.split("/").pop()?.replace(/^[\da-f-]{36}-/, "")}</span><Download className="size-4 shrink-0" /></Btn>)}</div>;
}

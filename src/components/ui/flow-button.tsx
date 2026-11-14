import { ArrowRight } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * "Flow" button: on hover a circle fills the button, the corners tighten and the arrow slides through.
 * Colours come from theme tokens (gold on the logo black); arrows flip for right-to-left pages.
 */
export function FlowButton({ text = "Modern Button", className, ...p }: { text?: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p} className={cn("group relative flex cursor-pointer items-center gap-1 overflow-hidden rounded-[100px] border-[1.5px] border-primary/50 bg-transparent px-8 py-3 text-sm font-semibold text-foreground transition-all duration-[600ms] ease-[cubic-bezier(0.23,1,0.32,1)] hover:rounded-[12px] hover:border-transparent hover:text-primary-foreground active:scale-[0.95] rtl:[&_svg]:-scale-x-100", className)}>
      <ArrowRight className="absolute start-[-25%] z-[9] h-4 w-4 fill-none stroke-foreground transition-all duration-[800ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:start-4 group-hover:stroke-primary-foreground" />
      <span className="relative z-[1] -translate-x-3 transition-all duration-[800ms] ease-out group-hover:translate-x-3 rtl:translate-x-3 rtl:group-hover:-translate-x-3">{text}</span>
      <span className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-primary opacity-0 transition-all duration-[800ms] ease-[cubic-bezier(0.19,1,0.22,1)] group-hover:h-[220px] group-hover:w-[220px] group-hover:opacity-100" />
      <ArrowRight className="absolute end-4 z-[9] h-4 w-4 fill-none stroke-foreground transition-all duration-[800ms] ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:end-[-25%] group-hover:stroke-primary-foreground" />
    </button>
  );
}

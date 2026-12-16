import { Info } from "lucide-react";
import type { ReactNode } from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** Flags sample content. Disappears everywhere once `demoMode` is off. */
export function DemoNotice({ children, className }: { children: ReactNode; className?: string }) {
  if (!siteConfig.demoMode) return null;
  return (
    <p className={cn("flex gap-2 rounded-field bg-brand-50 px-4 py-3 text-sm text-ink-600", className)}>
      <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-700" />
      <span>{children}</span>
    </p>
  );
}

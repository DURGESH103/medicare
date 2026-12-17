import Image from "next/image";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/** The default mark: a two-tone capsule in the brand colours. */
export function LogoMark({ className, inverse }: { className?: string; inverse?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden className={className}>
      <g transform="rotate(-45 20 20)">
        <path d="M20 9.5h-7a10.5 10.5 0 0 0 0 21h7z" fill={inverse ? "#fff" : "var(--brand)"} />
        <path d="M20 9.5h7a10.5 10.5 0 0 1 0 21h-7z" fill={inverse ? "var(--color-brand-300)" : "var(--ink)"} />
      </g>
    </svg>
  );
}

export function Logo({ inverse, className }: { inverse?: boolean; className?: string }) {
  const { logo, name } = siteConfig;
  if (logo.src) {
    return (
      <Image src={logo.src} alt={name} width={logo.width} height={logo.height} className={cn("h-9 w-auto", className)} />
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark inverse={inverse} className="size-9" />
      {/* A little smaller on narrow phones, so a longer name stays on one line. */}
      <span
        className={cn(
          "font-display text-[clamp(0.9375rem,calc(10vw_-_1.0625rem),1.375rem)] font-extrabold tracking-tight whitespace-nowrap",
          inverse && "text-white",
        )}
      >
        {name}
      </span>
    </span>
  );
}

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  description?: string;
  link?: { href: string; label: string };
  id?: string;
  className?: string;
}

export function SectionHeading({ title, description, link, id, className }: SectionHeadingProps) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-2 md:mb-10", className)}>
      <div>
        <h2 id={id} className="text-[1.75rem] leading-tight md:text-4xl">
          {title}
        </h2>
        {description && <p className="mt-2 max-w-xl text-ink-600 md:text-lg">{description}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="group inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand-700 hover:text-ink-900"
        >
          {link.label}
          <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
        </Link>
      )}
    </div>
  );
}

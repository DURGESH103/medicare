import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { shopHref } from "@/lib/shop-query";
import { cn } from "@/lib/utils";
import type { ProductQuery } from "@/types/catalog";

export function Pagination({ query, pageCount }: { query: ProductQuery; pageCount: number }) {
  const current = query.page ?? 1;
  if (pageCount <= 1) return null;

  const item = "grid size-11 place-items-center rounded-full font-semibold transition-colors hover:bg-brand-100";
  // First, last and the pages around the current one.
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1).filter(
    (page) => page === 1 || page === pageCount || Math.abs(page - current) <= 1,
  );

  return (
    <nav aria-label="Pagination" className="mt-12 flex items-center justify-center gap-1">
      {current > 1 && (
        <Link href={shopHref({ ...query, page: current - 1 })} aria-label="Previous page" className={item}>
          <ArrowLeft aria-hidden className="size-5" />
        </Link>
      )}
      {pages.map((page, index) => (
        <span key={page} className="flex items-center">
          {index > 0 && page - pages[index - 1] > 1 && <span className="px-2 text-ink-600">…</span>}
          <Link
            href={shopHref({ ...query, page })}
            aria-label={`Page ${page}`}
            aria-current={page === current ? "page" : undefined}
            className={cn(item, page === current && "bg-brand-600 text-white hover:bg-brand-600")}
          >
            {page}
          </Link>
        </span>
      ))}
      {current < pageCount && (
        <Link href={shopHref({ ...query, page: current + 1 })} aria-label="Next page" className={item}>
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      )}
    </nav>
  );
}

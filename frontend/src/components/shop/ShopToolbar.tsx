"use client";

import { SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { formatPrice, pluralise } from "@/lib/format";
import { countActiveFilters, shopHref, sortOptions } from "@/lib/shop-query";
import type { Category, ProductQuery, SortOption } from "@/types/catalog";
import { FilterPanel } from "./FilterPanel";

interface ShopToolbarProps {
  query: ProductQuery;
  categories: Category[];
  count: number;
}

function activeChips(query: ProductQuery, categories: Category[]) {
  const reset = { ...query, page: 1 };
  const chips = (query.categories ?? []).map((slug) => ({
    label: categories.find((category) => category.slug === slug)?.name ?? slug,
    href: shopHref({ ...reset, categories: query.categories?.filter((item) => item !== slug) }),
  }));
  const { minPrice, maxPrice } = query;
  if (minPrice !== undefined || maxPrice !== undefined) {
    const label =
      maxPrice === undefined
        ? `Over ${formatPrice(minPrice ?? 0)}`
        : minPrice === undefined
          ? `Under ${formatPrice(maxPrice)}`
          : `${formatPrice(minPrice)} to ${formatPrice(maxPrice)}`;
    chips.push({ label, href: shopHref({ ...reset, minPrice: undefined, maxPrice: undefined }) });
  }
  if (query.onOffer) chips.push({ label: "On offer", href: shopHref({ ...reset, onOffer: false }) });
  if (query.inStock) chips.push({ label: "In stock", href: shopHref({ ...reset, inStock: false }) });
  return chips;
}

export function ShopToolbar({ query, categories, count }: ShopToolbarProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const router = useRouter();
  const sortId = useId();
  const active = countActiveFilters(query);
  const chips = activeChips(query, categories);

  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-center gap-3">
        <p role="status" className="mr-auto text-ink-600 max-sm:w-full">
          {pluralise(count, "product")}
        </p>
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setFiltersOpen(true)}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold ring-1 ring-inset ring-line-strong sm:flex-none lg:hidden"
        >
          <SlidersHorizontal aria-hidden className="size-4" />
          Filters{active > 0 && ` (${active})`}
        </button>
        <label htmlFor={sortId} className="sr-only lg:not-sr-only">
          Sort by
        </label>
        <select
          id={sortId}
          value={query.sort}
          onChange={(event) =>
            router.push(shopHref({ ...query, sort: event.target.value as SortOption, page: 1 }), { scroll: false })
          }
          className="h-11 min-w-0 flex-1 rounded-full bg-white px-4 text-sm font-semibold ring-1 ring-inset ring-line-strong focus:ring-2 focus:ring-brand-600 focus:outline-none sm:flex-none"
        >
          {sortOptions.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {chips.length > 0 && (
        <ul aria-label="Active filters" className="mt-4 flex flex-wrap gap-2">
          {chips.map(({ label, href }) => (
            <li key={label}>
              <Link
                href={href}
                scroll={false}
                aria-label={`Remove filter: ${label}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-brand-100 pr-3 pl-4 text-sm font-medium text-brand-700 hover:bg-brand-200"
              >
                {label}
                <X aria-hidden className="size-4" />
              </Link>
            </li>
          ))}
          <li>
            <Link
              href={shopHref({ q: query.q, sort: query.sort })}
              scroll={false}
              className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-brand-700 underline underline-offset-4"
            >
              Clear all
            </Link>
          </li>
        </ul>
      )}

      <Drawer open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-5">
          <FilterPanel query={query} categories={categories} />
        </div>
        <div className="grid grid-cols-2 gap-3 border-t border-line px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <ButtonLink href={shopHref({ q: query.q, sort: query.sort })} scroll={false} variant="secondary" size="sm">
            Clear all
          </ButtonLink>
          <Button size="sm" onClick={() => setFiltersOpen(false)}>
            Show {pluralise(count, "product")}
          </Button>
        </div>
      </Drawer>
    </div>
  );
}

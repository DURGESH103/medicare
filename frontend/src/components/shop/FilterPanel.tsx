"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/format";
import { shopHref } from "@/lib/shop-query";
import { cn } from "@/lib/utils";
import type { Category, ProductQuery } from "@/types/catalog";

const priceBands = [
  { max: 200 },
  { min: 200, max: 500 },
  { min: 500, max: 1000 },
  { min: 1000 },
] as const satisfies { min?: number; max?: number }[];

function bandLabel({ min, max }: { min?: number; max?: number }): string {
  if (min === undefined) return `Under ${formatPrice(max ?? 0)}`;
  if (max === undefined) return `Over ${formatPrice(min)}`;
  return `${formatPrice(min)} to ${formatPrice(max)}`;
}

interface FilterPanelProps {
  query: ProductQuery;
  categories: Category[];
}

function CheckboxRow({ label, count, checked, onChange }: { label: string; count?: number; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex min-h-11 items-center gap-3 rounded-field px-2 hover:bg-brand-50">
      <input type="checkbox" checked={checked} onChange={onChange} className="size-5 shrink-0 accent-brand-600" />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-sm text-ink-600">{count}</span>}
    </label>
  );
}

/** Filter controls shared by the desktop sidebar and the mobile drawer. */
export function FilterPanel({ query, categories }: FilterPanelProps) {
  const router = useRouter();
  const id = useId();
  const [priceError, setPriceError] = useState("");
  const selected = query.categories ?? [];

  const apply = (changes: Partial<ProductQuery>) =>
    router.push(shopHref({ ...query, ...changes, page: 1 }), { scroll: false });

  const toggleCategory = (slug: string) =>
    apply({ categories: selected.includes(slug) ? selected.filter((item) => item !== slug) : [...selected, slug] });

  const applyPrice = (form: FormData) => {
    const read = (name: string) => {
      const value = String(form.get(name) ?? "").trim();
      return value === "" ? undefined : Math.max(0, Math.round(Number(value)));
    };
    const minPrice = read("min");
    const maxPrice = read("max");
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      setPriceError("The lowest price must be less than the highest.");
      return;
    }
    setPriceError("");
    apply({ minPrice, maxPrice });
  };

  const legend = "mb-1 px-2 font-display text-lg font-bold";
  const input =
    "h-11 w-full min-w-0 rounded-field px-3 ring-1 ring-inset ring-line-strong placeholder:text-ink-600 focus:ring-2 focus:ring-brand-600 focus:outline-none";

  return (
    <div className="space-y-7">
      <fieldset>
        <legend className={legend}>Category</legend>
        {categories.map(({ slug, name, productCount }) => (
          <CheckboxRow key={slug} label={name} count={productCount} checked={selected.includes(slug)} onChange={() => toggleCategory(slug)} />
        ))}
      </fieldset>

      <fieldset>
        <legend className={legend}>Price</legend>
        <div className="mt-2 flex flex-wrap gap-2 px-2">
          {priceBands.map((band: { min?: number; max?: number }) => {
            const active = query.minPrice === band.min && query.maxPrice === band.max;
            return (
              <button
                key={bandLabel(band)}
                type="button"
                aria-pressed={active}
                onClick={() => apply(active ? { minPrice: undefined, maxPrice: undefined } : { minPrice: band.min, maxPrice: band.max })}
                className={cn(
                  "min-h-11 rounded-full px-3.5 text-sm font-medium ring-1 ring-inset transition-colors",
                  active ? "bg-brand-600 text-white ring-brand-600" : "ring-line-strong hover:bg-brand-50",
                )}
              >
                {bandLabel(band)}
              </button>
            );
          })}
        </div>
        {/* Re-keyed so the inputs follow the URL when a band or reset is used. */}
        <form key={`${query.minPrice}-${query.maxPrice}`} action={applyPrice} className="mt-4 px-2">
          <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            <div>
              <label htmlFor={`${id}-min`} className="mb-1 block text-sm text-ink-600">
                From
              </label>
              <input id={`${id}-min`} name="min" type="number" inputMode="numeric" min={0} defaultValue={query.minPrice} className={input} />
            </div>
            <div>
              <label htmlFor={`${id}-max`} className="mb-1 block text-sm text-ink-600">
                To
              </label>
              <input id={`${id}-max`} name="max" type="number" inputMode="numeric" min={0} defaultValue={query.maxPrice} className={input} />
            </div>
            <Button type="submit" size="sm" variant="soft">
              Apply
            </Button>
          </div>
          {priceError && (
            <p role="alert" className="mt-2 text-sm font-medium text-danger">
              {priceError}
            </p>
          )}
        </form>
      </fieldset>

      <fieldset>
        <legend className={legend}>More</legend>
        <CheckboxRow label="On offer" checked={Boolean(query.onOffer)} onChange={() => apply({ onOffer: !query.onOffer })} />
        <CheckboxRow label="In stock only" checked={Boolean(query.inStock)} onChange={() => apply({ inStock: !query.inStock })} />
      </fieldset>
    </div>
  );
}

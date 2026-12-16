import type { Category, ProductQuery } from "@/types/catalog";
import { FilterPanel } from "./FilterPanel";

export function FilterSidebar({ query, categories }: { query: ProductQuery; categories: Category[] }) {
  return (
    <aside aria-label="Filters" className="hidden lg:block">
      <div className="sticky top-24 -ml-2 max-h-[calc(100dvh-7rem)] overflow-y-auto overscroll-contain pr-2 pb-6 [scrollbar-width:thin]">
        <FilterPanel query={query} categories={categories} />
      </div>
    </aside>
  );
}

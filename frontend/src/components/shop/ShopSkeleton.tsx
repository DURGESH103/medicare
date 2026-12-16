import { productGridClass } from "@/components/product/ProductGrid";

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div aria-hidden className={productGridClass}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <div className="skeleton aspect-square !rounded-card" />
          <div className="skeleton mt-4 h-3.5 w-1/3" />
          <div className="skeleton mt-2.5 h-4 w-4/5" />
          <div className="skeleton mt-3 h-5 w-1/4" />
          <div className="skeleton mt-4 h-11 !rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function ShopSkeleton() {
  return (
    <div className="container-page grid gap-10 pt-8 pb-20 lg:grid-cols-[16rem_minmax(0,1fr)]">
      <p role="status" className="sr-only">
        Loading products
      </p>
      <div aria-hidden className="hidden space-y-4 lg:block">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="skeleton h-6" />
        ))}
      </div>
      <div>
        <div aria-hidden className="skeleton mb-8 h-10 w-56" />
        <ProductGridSkeleton />
      </div>
    </div>
  );
}

import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGrid } from "@/components/product/ProductGrid";
import { FilterSidebar } from "@/components/shop/FilterSidebar";
import { Pagination } from "@/components/shop/Pagination";
import { ShopSkeleton } from "@/components/shop/ShopSkeleton";
import { ShopToolbar } from "@/components/shop/ShopToolbar";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCategories, getProducts } from "@/lib/api";
import { PAGE_SIZE, parseShopQuery, type RawSearchParams } from "@/lib/shop-query";

export const metadata: Metadata = {
  title: "Shop all products",
  description: "Browse personal care, baby care, vitamins, first aid, hygiene products and health devices.",
  alternates: { canonical: "/shop" },
};

async function ShopResults({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const query = parseShopQuery(await searchParams);
  const [products, categories] = await Promise.all([
    getProducts({ ...query, pageSize: PAGE_SIZE }),
    getCategories(),
  ]);
  const only = query.categories?.length === 1 && categories.find(({ slug }) => slug === query.categories?.[0]);
  const title = query.q ? `Results for “${query.q}”` : only ? only.name : "Shop all products";

  return (
    <>
      <PageHeader
        title={title}
        breadcrumb={only ? only.name : "Shop"}
        description={only && !query.q ? only.description : undefined}
      />
      <div className="container-page grid gap-10 pb-16 md:pb-24 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <FilterSidebar query={query} categories={categories} />
        <section aria-label="Products" className="min-w-0">
          <ShopToolbar query={query} categories={categories} count={products.count} />
          {products.results.length > 0 ? (
            <>
              <ProductGrid products={products.results} eagerCount={4} headingLevel="h2" className="xl:!grid-cols-3" />
              <Pagination query={query} pageCount={Math.ceil(products.count / PAGE_SIZE)} />
            </>
          ) : (
            <EmptyState
              icon={SearchX}
              title="No products match"
              description="Try a shorter search or fewer filters. We can also order items in for you."
            >
              <ButtonLink href="/shop">Show all products</ButtonLink>
              <ButtonLink href="/contact" variant="secondary">
                Ask us to find it
              </ButtonLink>
            </EmptyState>
          )}
        </section>
      </div>
    </>
  );
}

export default function ShopPage({ searchParams }: PageProps<"/shop">) {
  return (
    <Suspense fallback={<ShopSkeleton />}>
      <ShopResults searchParams={searchParams} />
    </Suspense>
  );
}

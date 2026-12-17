import { Check, RotateCcw, ShieldAlert, Truck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrescriptionPanel } from "@/components/product/PrescriptionPanel";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductGrid } from "@/components/product/ProductGrid";
import { PurchasePanel } from "@/components/product/PurchasePanel";
import { WishlistButton } from "@/components/product/WishlistButton";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { Price } from "@/components/ui/Price";
import { Rating, Stars } from "@/components/ui/Rating";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { siteConfig } from "@/config/site";
import { getCategories, getProduct, getProducts, getRelatedProducts, getReviews } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import { toSnapshot } from "@/store/snapshot";
import type { Product } from "@/types/catalog";

/** Categories that cannot be returned unless damaged, expired or incorrect. */
const finalSale = ["medicines", "vitamins", "vitamins-supplements", "nutrition-wellness"];

export async function generateStaticParams() {
  const { results } = await getProducts({ pageSize: 100 });
  return results.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Product not found" };
  return {
    title: `${product.name}, ${product.packSize}`,
    description: product.summary,
    alternates: { canonical: `/product/${product.slug}` },
    openGraph: { title: product.name, description: product.summary, images: [product.images[0].src] },
  };
}

function StructuredData({ product }: { product: Product }) {
  const { url, currency, demoMode } = siteConfig;
  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.summary,
    brand: { "@type": "Brand", name: product.brand },
    image: product.images.map((image) => new URL(image.src, url).href),
    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: currency,
      availability: `https://schema.org/${product.stock > 0 ? "InStock" : "OutOfStock"}`,
      url: `${url}/product/${product.slug}`,
    },
    // Sample ratings must never reach search engines.
    ...(!demoMode && product.reviewCount > 0 && {
      aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount },
    }),
  };
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
  );
}

function StockStatus({ stock }: { stock: number }) {
  if (stock < 1) return <p className="font-semibold text-danger">Out of stock</p>;
  if (stock <= 10) return <p className="font-semibold text-danger">Only {stock} left</p>;
  return <p className="font-semibold text-brand-700">In stock</p>;
}

async function ProductDetails({ params }: { params: Promise<{ slug: string }> }) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const [related, categories, reviews] = await Promise.all([
    getRelatedProducts(product),
    getCategories(),
    getReviews(product.id),
  ]);
  const category = categories.find(({ slug }) => slug === product.category);
  const snapshot = toSnapshot(product);
  const { delivery, demoMode } = siteConfig;

  return (
    <>
      <StructuredData product={product} />
      <div className="container-page pt-2 md:pt-6">
        <Breadcrumbs
          items={[
            { label: "Shop", href: "/shop" },
            ...(category ? [{ label: category.name, href: `/shop?category=${category.slug}` }] : []),
            { label: product.name },
          ]}
        />
        <div className="mt-2 grid gap-8 md:mt-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-14">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <ProductGallery images={product.images} action={<WishlistButton product={snapshot} className="shadow-card" />} />
          </div>

          <div>
            <p className="text-ink-600">
              {product.brand}, {product.packSize}
            </p>
            <h1 className="mt-1 text-3xl leading-tight md:text-[2.75rem]">{product.name}</h1>
            <div className="mt-3 flex items-center gap-4">
              <Rating value={product.rating} count={product.reviewCount} />
              <StockStatus stock={product.stock} />
            </div>
            <p className="mt-4 text-lg text-ink-600">{product.summary}</p>
            <div className="mt-5">
              <Price price={product.price} compareAtPrice={product.compareAtPrice} size="lg" showDiscount />
              <p className="mt-1 text-sm text-ink-600">Inclusive of all taxes</p>
            </div>

            <ul className="my-6 space-y-2">
              {product.highlights.map((highlight) => (
                <li key={highlight} className="flex items-center gap-2.5">
                  <Check aria-hidden className="size-4 shrink-0 text-brand-600" strokeWidth={3} />
                  {highlight}
                </li>
              ))}
            </ul>

            {product.requiresPrescription ? <PrescriptionPanel product={snapshot} /> : <PurchasePanel product={snapshot} />}

            <ul className="mt-6 space-y-3 border-y border-line py-5 text-ink-600 [&_svg]:mt-0.5 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-brand-600 [&>li]:flex [&>li]:gap-3">
              <li>
                <Truck aria-hidden />
                Delivered in {delivery.estimate}. Free on orders over {formatPrice(delivery.freeAbove)}.
              </li>
              <li>
                <RotateCcw aria-hidden />
                {finalSale.includes(product.category)
                  ? "This product can only be returned if damaged, expired or incorrect."
                  : `Unopened items can be returned within ${delivery.returnWindowDays} days.`}
              </li>
            </ul>

            <section className="mt-8">
              <h2 className="text-2xl">About this product</h2>
              <p className="mt-2 text-ink-600">{product.description}</p>
            </section>
            <section className="mt-8">
              <h2 className="text-2xl">Product information</h2>
              <dl className="mt-2 divide-y divide-line">
                {[...product.details, { label: "Pack size", value: product.packSize }, { label: "Product code", value: product.sku }].map(
                  ({ label, value }) => (
                    <div key={label} className="grid grid-cols-[9rem_1fr] gap-4 py-3">
                      <dt className="text-ink-600">{label}</dt>
                      <dd className="font-medium">{value}</dd>
                    </div>
                  ),
                )}
              </dl>
            </section>
            <section className="mt-8">
              <h2 className="text-2xl">How to use</h2>
              <p className="mt-2 text-ink-600">{product.directions}</p>
            </section>
            <section className="mt-8 rounded-card bg-surface p-5 ring-1 ring-line">
              <h2 className="flex items-center gap-2 text-lg">
                <ShieldAlert aria-hidden className="size-5 text-brand-700" />
                Safety information
              </h2>
              <p className="mt-2 text-ink-600">{product.safety}</p>
            </section>
            {reviews.length > 0 && (
              <section className="mt-8">
                <h2 className="text-2xl">Customer reviews</h2>
                <p className="mt-1 text-sm text-ink-600">
                  {demoMode ? "This shop is not open yet, so some reviews may be samples." : "From customers who received this product."}
                </p>
                <ul className="mt-2 divide-y divide-line">
                  {reviews.map((review) => (
                    <li key={review.id} className="py-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <Stars value={review.rating} />
                        <span className="font-semibold">{review.author}</span>
                        <span className="text-sm text-ink-600">{formatDate(review.createdAt)}</span>
                      </div>
                      {review.comment && <p className="mt-1.5 text-ink-600">{review.comment}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="container-page py-14 md:py-24">
          <SectionHeading id="related-heading" title="You may also need" />
          <ProductGrid products={related} className="md:!grid-cols-4" />
        </section>
      )}
    </>
  );
}

function ProductSkeleton() {
  return (
    <div className="container-page grid gap-10 py-10 lg:grid-cols-2">
      <p role="status" className="sr-only">
        Loading product
      </p>
      <div aria-hidden className="skeleton aspect-square !rounded-panel" />
      <div aria-hidden className="space-y-5">
        <div className="skeleton h-5 w-1/3" />
        <div className="skeleton h-12 w-4/5" />
        <div className="skeleton h-24" />
        <div className="skeleton h-12 !rounded-full" />
      </div>
    </div>
  );
}

export default function ProductPage({ params }: PageProps<"/product/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails params={params} />
    </Suspense>
  );
}

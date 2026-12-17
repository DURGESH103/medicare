import { ProductCard } from "@/components/product/ProductCard";
import { Carousel } from "@/components/ui/Carousel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getBestSellers } from "@/lib/api";

export async function BestSellers() {
  const products = await getBestSellers();
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="best-sellers-heading" className="overflow-hidden bg-surface py-14 md:py-24">
      <div className="container-page">
        <Carousel
          label="Best sellers"
          header={
            <SectionHeading id="best-sellers-heading" title="Best sellers" description="What customers reorder most." />
          }
        >
          {products.map((product) => (
            <li key={product.id} className="w-[min(44vw,15rem)] md:w-64 lg:w-[17.5rem]">
              <ProductCard product={product} />
            </li>
          ))}
        </Carousel>
      </div>
    </section>
  );
}

import { ProductCard } from "@/components/product/ProductCard";
import { Carousel } from "@/components/ui/Carousel";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getBestSellers, getProducts } from "@/lib/api";

/** Products marked as best sellers in the dashboard. Until there are some, the newest products. */
export async function BestSellers() {
  const bestSellers = await getBestSellers();
  const products = bestSellers.length > 0 ? bestSellers : (await getProducts({ sort: "newest", inStock: true, pageSize: 8 })).results;
  if (products.length === 0) return null;

  const [title, description] =
    bestSellers.length > 0 ? ["Best sellers", "What customers reorder most."] : ["New in the shop", "The latest products we added."];
  return (
    <section aria-labelledby="best-sellers-heading" className="overflow-hidden bg-surface py-14 md:py-24">
      <div className="container-page">
        <Carousel label={title} header={<SectionHeading id="best-sellers-heading" title={title} description={description} />}>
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

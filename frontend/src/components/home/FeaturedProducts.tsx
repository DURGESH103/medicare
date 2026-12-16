import { Reveal } from "@/components/motion/Reveal";
import { ProductGrid } from "@/components/product/ProductGrid";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getFeaturedProducts } from "@/lib/api";

export async function FeaturedProducts() {
  const products = await getFeaturedProducts();
  return (
    <section aria-labelledby="featured-heading" className="container-page pb-14 md:pb-24">
      <SectionHeading
        id="featured-heading"
        title="Featured products"
        description="Useful things to keep at home, picked by our pharmacists."
        link={{ href: "/shop", label: "Shop everything" }}
      />
      <Reveal>
        <ProductGrid products={products.slice(0, 8)} />
      </Reveal>
    </section>
  );
}

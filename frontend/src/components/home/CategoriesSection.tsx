import { Reveal } from "@/components/motion/Reveal";
import { CategoryCard } from "@/components/product/CategoryCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getCategories } from "@/lib/api";

export async function CategoriesSection() {
  const categories = await getCategories();
  return (
    <section aria-labelledby="categories-heading" className="container-page py-14 md:py-24">
      <SectionHeading id="categories-heading" title="Shop by category" link={{ href: "/categories", label: "All categories" }} />
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:gap-x-6 md:gap-y-10 lg:grid-cols-4">
        {categories.map((category, index) => {
          // Wide, narrow, narrow / narrow, narrow, wide on large screens.
          const wide = index % 6 === 0 || index % 6 === 5;
          // A last one left alone in its row fills it.
          const alone = index === categories.length - 1 && index % 6 === 0;
          return (
            <li key={category.slug} className={alone ? "col-span-full" : wide ? "lg:col-span-2" : undefined}>
              <Reveal delay={(index % 3) * 0.06}>
                <CategoryCard category={category} wide={wide} />
              </Reveal>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

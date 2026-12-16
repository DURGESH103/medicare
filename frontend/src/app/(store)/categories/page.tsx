import type { Metadata } from "next";
import { CategoryCard } from "@/components/product/CategoryCard";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCategories } from "@/lib/api";

export const metadata: Metadata = {
  title: "Categories",
  description: "Find medicines, vitamins, personal care, baby care, health devices and nutrition products.",
};

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <>
      <PageHeader title="Categories" description="Not sure where something lives? Search from the top of any page." />
      <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-7 pb-16 md:gap-x-6 md:gap-y-12 md:pb-24 lg:grid-cols-3">
        {categories.map((category, index) => (
          <li key={category.slug}>
            <CategoryCard category={category} eager={index < 3} headingLevel="h2" />
          </li>
        ))}
      </ul>
    </>
  );
}

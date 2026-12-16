import { cn } from "@/lib/utils";
import type { Product } from "@/types/catalog";
import { ProductCard } from "./ProductCard";

export const productGridClass = "grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 md:gap-y-10 xl:grid-cols-4";

interface ProductGridProps {
  products: Product[];
  eagerCount?: number;
  className?: string;
  headingLevel?: "h2" | "h3";
}

export function ProductGrid({ products, eagerCount = 0, className, headingLevel }: ProductGridProps) {
  return (
    <ul className={cn(productGridClass, className)}>
      {products.map((product, index) => (
        <li key={product.id}>
          <ProductCard product={product} eager={index < eagerCount} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}

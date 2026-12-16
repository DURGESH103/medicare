import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { pluralise } from "@/lib/format";
import type { Category } from "@/types/catalog";

interface CategoryCardProps {
  category: Category;
  wide?: boolean;
  eager?: boolean;
  headingLevel?: "h2" | "h3";
}

export function CategoryCard({ category, wide, eager, headingLevel: Heading = "h3" }: CategoryCardProps) {
  return (
    <Link href={`/shop?category=${category.slug}`} className="group block h-full rounded-panel">
      <div className="relative h-40 overflow-hidden rounded-panel bg-brand-100 xs:h-48 md:h-60 lg:h-72">
        <Image
          src={category.image}
          alt={category.imageAlt}
          fill
          loading={eager ? "eager" : "lazy"}
          sizes={wide ? "50vw" : "(min-width: 1024px) 25vw, 50vw"}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      </div>
      <div className="mt-3 flex items-start justify-between gap-2 px-1">
        <div>
          <Heading className="text-base leading-snug md:text-xl">{category.name}</Heading>
          <p className="hidden text-sm text-ink-600 md:block">{category.description}</p>
          <p className="text-sm text-ink-600 md:hidden">{pluralise(category.productCount, "product")}</p>
        </div>
        <span className="hidden size-10 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700 transition-colors group-hover:bg-brand-600 group-hover:text-white md:grid">
          <ArrowUpRight aria-hidden className="size-5" />
        </span>
      </div>
    </Link>
  );
}

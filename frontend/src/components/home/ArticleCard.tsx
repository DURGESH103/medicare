import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Article } from "@/types/content";

interface ArticleCardProps {
  article: Article;
  layout?: "stacked" | "row";
  large?: boolean;
  eager?: boolean;
  headingLevel?: "h2" | "h3";
}

export function ArticleCard({ article, layout = "stacked", large, eager, headingLevel: Heading = "h3" }: ArticleCardProps) {
  const row = layout === "row";
  return (
    <article className={cn("group relative", row && "flex items-center gap-4 md:gap-6")}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-card bg-brand-100",
          row ? "h-28 w-28 md:h-40 md:w-52" : large ? "h-56 md:h-[25rem]" : "h-52 md:h-60",
        )}
      >
        <Image
          src={article.image}
          alt={article.imageAlt}
          fill
          loading={eager ? "eager" : "lazy"}
          sizes={row ? "(min-width: 768px) 210px, 112px" : "(min-width: 1024px) 50vw, 100vw"}
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
      </div>
      <div className={row ? undefined : "mt-4"}>
        <p className="text-sm text-ink-600">
          {article.topic}, {article.readingMinutes} min read
        </p>
        <Heading className={cn("mt-1 leading-snug", large ? "text-2xl md:text-3xl" : "text-lg md:text-xl")}>
          <Link
            href={`/wellness/${article.slug}`}
            className="decoration-brand-300 decoration-2 underline-offset-4 group-hover:underline after:absolute after:inset-0"
          >
            {article.title}
          </Link>
        </Heading>
        <p className={cn("mt-2 text-ink-600", row && "max-md:hidden")}>{article.excerpt}</p>
      </div>
    </article>
  );
}

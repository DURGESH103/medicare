import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleCard } from "@/components/home/ArticleCard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getArticle, getArticles } from "@/lib/api";

export async function generateStaticParams() {
  return (await getArticles()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/wellness/[slug]">): Promise<Metadata> {
  const article = await getArticle((await params).slug);
  if (!article) return { title: "Article not found" };
  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: `/wellness/${article.slug}` },
    openGraph: { type: "article", title: article.title, description: article.excerpt, images: [article.image] },
  };
}

async function ArticleContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [article, articles] = await Promise.all([getArticle(slug), getArticles()]);
  if (!article) notFound();

  return (
    <>
      <article className="container-page pt-4 md:pt-6">
        <Breadcrumbs items={[{ label: "Health & wellness", href: "/wellness" }, { label: article.title }]} />
        <header className="mt-3 max-w-3xl">
          <h1 className="text-[2rem] leading-tight md:text-5xl">{article.title}</h1>
          <p className="mt-3 text-lg text-ink-600 md:text-xl">{article.excerpt}</p>
          <p className="mt-3 text-sm text-ink-600">
            {article.topic}, {article.readingMinutes} min read
          </p>
        </header>
        <div className="relative mt-7 h-64 overflow-hidden rounded-panel md:h-[30rem]">
          <Image
            src={article.image}
            alt={article.imageAlt}
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 1312px) 1250px, 100vw"
            className="object-cover"
          />
        </div>
        <div className="mx-auto mt-10 max-w-[42rem] space-y-9 text-lg leading-relaxed">
          {article.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-2xl md:text-3xl">{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-3 text-ink-600">
                  {paragraph}
                </p>
              ))}
              {section.points && (
                <ul className="mt-4 list-disc space-y-2 pl-6 marker:text-brand-600">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <aside className="rounded-card bg-brand-50 p-6 text-base">
            <p>
              This article is general information, not medical advice. If you have symptoms or questions about your health, speak to a
              doctor or pharmacist.
            </p>
            <ButtonLink href="/contact" size="sm" className="mt-4">
              Ask a pharmacist
            </ButtonLink>
          </aside>
        </div>
      </article>
      <section aria-labelledby="more-heading" className="container-page py-14 md:py-24">
        <SectionHeading id="more-heading" title="Keep reading" link={{ href: "/wellness", label: "All articles" }} />
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {articles
            .filter((item) => item.slug !== article.slug)
            .slice(0, 3)
            .map((item, index) => (
              <li key={item.slug} className={index === 2 ? "sm:max-lg:hidden" : undefined}>
                <ArticleCard article={item} />
              </li>
            ))}
        </ul>
      </section>
    </>
  );
}

export default function ArticlePage({ params }: PageProps<"/wellness/[slug]">) {
  return (
    <Suspense
      fallback={
        <div role="status" aria-label="Loading article" className="container-page py-10">
          <div className="skeleton h-12 w-2/3" />
          <div className="skeleton mt-8 h-96 !rounded-panel" />
        </div>
      }
    >
      <ArticleContent params={params} />
    </Suspense>
  );
}

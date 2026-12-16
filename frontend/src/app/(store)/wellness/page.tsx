import type { Metadata } from "next";
import { ArticleCard } from "@/components/home/ArticleCard";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { PageHeader } from "@/components/ui/PageHeader";
import { getArticles } from "@/lib/api";

export const metadata: Metadata = {
  title: "Health & wellness",
  description: "Practical, general reading about medicines at home, first aid and everyday habits.",
};

export default async function WellnessPage() {
  const articles = await getArticles();
  return (
    <>
      <PageHeader
        title="Health & wellness"
        description="Practical reading for everyday life. General information only, never a replacement for medical advice."
      />
      <div className="container-page pb-16 md:pb-24">
        <DemoNotice className="mb-8 w-fit">Sample articles. Have a qualified professional review health content before publishing.</DemoNotice>
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, index) => (
            <li key={article.slug}>
              <ArticleCard article={article} eager={index < 3} headingLevel="h2" />
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

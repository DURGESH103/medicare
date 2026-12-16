import { Reveal } from "@/components/motion/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getArticles } from "@/lib/api";
import { ArticleCard } from "./ArticleCard";

export async function WellnessSection() {
  const [lead, ...rest] = await getArticles();
  if (!lead) return null;
  return (
    <section aria-labelledby="wellness-heading" className="container-page py-14 md:py-24">
      <SectionHeading
        id="wellness-heading"
        title="Health and wellness"
        description="Practical reading for everyday life. General information only, never a replacement for medical advice."
        link={{ href: "/wellness", label: "All articles" }}
      />
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <Reveal>
          <ArticleCard article={lead} large />
        </Reveal>
        <ul className="space-y-6">
          {rest.slice(0, 3).map((article, index) => (
            <li key={article.slug}>
              <Reveal delay={index * 0.06}>
                <ArticleCard article={article} layout="row" />
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

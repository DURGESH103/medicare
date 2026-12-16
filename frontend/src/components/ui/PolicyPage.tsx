import Link from "next/link";
import { siteConfig } from "@/config/site";
import { DemoNotice } from "./DemoNotice";
import { PageHeader } from "./PageHeader";

export interface PolicySection {
  title: string;
  paragraphs: string[];
  points?: string[];
}

export function PolicyPage({ title, description, sections }: { title: string; description: string; sections: PolicySection[] }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <div className="container-page pb-16 md:pb-24">
        <div className="max-w-3xl space-y-9">
          <DemoNotice>Template text. Have a legal professional adapt it to your business and local law before launch.</DemoNotice>
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-2xl">{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph} className="mt-2 text-ink-600">
                  {paragraph}
                </p>
              ))}
              {section.points && (
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-ink-600 marker:text-brand-600">
                  {section.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
          <p className="border-t border-line pt-6">
            Questions?{" "}
            <Link href="/contact" className="font-semibold text-brand-700 underline underline-offset-2">
              Contact {siteConfig.name}
            </Link>
            .
          </p>
        </div>
      </div>
    </>
  );
}

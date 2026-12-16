import { Plus } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { faqGroups } from "@/data/faqs";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Answers about delivery, prescriptions, returns and products.",
};

export default function FaqPage() {
  return (
    <>
      <PageHeader title="Frequently asked questions" breadcrumb="FAQ" />
      <div className="container-page space-y-12 pb-16 md:space-y-16 md:pb-24">
        {faqGroups.map(({ title, items }) => (
          <section key={title} className="grid gap-3 lg:grid-cols-[1fr_2fr] lg:gap-12">
            <h2 className="text-2xl md:text-3xl">{title}</h2>
            <div className="divide-y divide-line border-y border-line">
              {items.map(({ question, answer }) => (
                <details key={question} className="group">
                  <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-4 text-lg font-semibold hover:text-brand-700 [&::-webkit-details-marker]:hidden">
                    {question}
                    <Plus aria-hidden className="size-5 shrink-0 text-brand-600 transition-transform duration-200 group-open:rotate-45" />
                  </summary>
                  <p className="max-w-2xl pr-8 pb-5 text-ink-600">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
        <div className="rounded-panel bg-brand-50 p-7 md:flex md:items-center md:justify-between md:p-10">
          <div>
            <h2 className="text-2xl">Still have a question?</h2>
            <p className="mt-1 text-ink-600">A pharmacist or someone from the team will get back to you.</p>
          </div>
          <ButtonLink href="/contact" className="mt-5 md:mt-0">
            Contact us
          </ButtonLink>
        </div>
      </div>
    </>
  );
}

import type { Metadata } from "next";
import { Suspense } from "react";
import { PrescriptionForm } from "@/components/forms/PrescriptionForm";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { PageHeader } from "@/components/ui/PageHeader";
import { siteConfig } from "@/config/site";
import { getProducts } from "@/lib/api";
import { phoneHref } from "@/lib/format";

export const metadata: Metadata = {
  title: "Upload a prescription",
  description: "Send your prescription securely for a pharmacist to review before your medicine is dispensed.",
};

const checklist = [
  "Patient's name and the date",
  "Medicine, strength and how often to take it",
  "Doctor's name, registration number and signature",
  "All four corners of the page, in focus",
];

async function Form({ searchParams }: PageProps<"/prescription">) {
  const { product } = await searchParams;
  const { results } = await getProducts({ requiresPrescription: true, pageSize: 100 });
  const products = results.map(({ slug, name }) => ({ slug, name }));
  const defaultProduct = products.find(({ slug }) => slug === product)?.slug;
  return <PrescriptionForm key={defaultProduct} products={products} defaultProduct={defaultProduct} />;
}

export default function PrescriptionPage(props: PageProps<"/prescription">) {
  return (
    <>
      <PageHeader
        title="Upload a prescription"
        description={`A pharmacist reviews every prescription ${siteConfig.prescription.reviewTime}. We only dispense once it is approved.`}
      />
      <div className="container-page">
        <DemoNotice className="mb-8 w-fit">
          We do not sell prescription medicines yet. Please do not send a real prescription until the shop has opened.
        </DemoNotice>
      </div>
      <div className="container-page grid gap-10 pb-16 md:pb-24 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <Suspense fallback={<div role="status" aria-label="Loading form" className="skeleton h-96 !rounded-panel" />}>
          <Form {...props} />
        </Suspense>
        <aside className="self-start rounded-panel bg-brand-50 p-6 lg:sticky lg:top-28">
          <h2 className="text-xl">Check it shows</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-brand-600">
            {checklist.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-5 text-ink-600">
            Need help? Call{" "}
            <a href={phoneHref} className="font-semibold text-brand-700 underline underline-offset-2">
              {siteConfig.contact.phone}
            </a>
            .
          </p>
        </aside>
      </div>
    </>
  );
}

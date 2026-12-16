"use client";

import { FileText } from "lucide-react";
import { useEffect } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { siteConfig } from "@/config/site";
import { formatDate } from "@/lib/format";
import { account, usePrescriptions, useUser } from "@/store/account";
import type { PrescriptionRequest, ProductSnapshot } from "@/types/commerce";
import { PurchasePanel } from "./PurchasePanel";

function statusText({ status, remainingQuantity, validUntil }: PrescriptionRequest): string {
  if (status === "pending") return "is waiting for a pharmacist to review it";
  if (status === "rejected") return "could not be approved. Please contact us or upload a new one";
  return remainingQuantity > 0
    ? `is approved. You can order ${remainingQuantity} until ${formatDate(validUntil)}`
    : "has been used or is out of date. Please upload a new one";
}

/** Replaces add-to-cart for prescription-only medicines until a pharmacist approves. */
export function PrescriptionPanel({ product }: { product: ProductSnapshot }) {
  const email = useUser()?.email;
  const requests = usePrescriptions()?.filter((item) => item.productSlug === product.slug) ?? [];
  const approved = requests.find((item) => item.remainingQuantity > 0);
  const request = approved ?? requests[0];

  useEffect(() => {
    if (email) account.loadPrescriptions().catch(() => undefined);
  }, [email]);

  const steps = [
    "Upload a clear photo or PDF of your prescription",
    `A pharmacist reviews it ${siteConfig.prescription.reviewTime}`,
    "Once approved, come back here to add it to your cart",
  ];
  return (
    <div className="rounded-panel bg-brand-50 p-5 ring-1 ring-brand-200 md:p-6">
      <h2 className="text-xl">{approved ? "Prescription approved" : "Prescription needed"}</h2>
      {!approved && (
        <>
          <p className="mt-1 text-ink-600">This medicine cannot be added to the cart yet. Here is how to order it:</p>
          <ol className="mt-4 space-y-2.5">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink-900 text-xs font-bold text-white">{index + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </>
      )}
      {request && (
        <p role="status" className="mt-4 rounded-field bg-white px-4 py-3 text-sm">
          Your request <strong>{request.reference}</strong> {statusText(request)}.
        </p>
      )}
      {approved ? (
        <div className="lg:mt-5">
          <PurchasePanel
            product={{ ...product, prescriptionApproved: true, stock: Math.min(product.stock, approved.remainingQuantity) }}
          />
        </div>
      ) : (
        <ButtonLink href={`/prescription?product=${product.slug}`} className="mt-5 w-full">
          <FileText aria-hidden className="size-4" />
          {request ? "Upload another prescription" : "Upload prescription"}
        </ButtonLink>
      )}
    </div>
  );
}

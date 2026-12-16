import { FileText } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PrescriptionRequest, PrescriptionStatus } from "@/types/commerce";
import { card, empty, pills } from "./styles";

const statusPill: Record<PrescriptionStatus, string> = {
  pending: pills.active,
  approved: pills.done,
  rejected: pills.stopped,
};

const labels: Record<PrescriptionStatus, string> = {
  pending: "Waiting for review",
  approved: "Approved",
  rejected: "Not approved",
};

function noteFor({ status, remainingQuantity, validUntil, reviewerNote }: PrescriptionRequest) {
  const order =
    status !== "approved"
      ? ""
      : remainingQuantity > 0
        ? `You can order ${remainingQuantity} until ${formatDate(validUntil)}.`
        : "Already ordered, or no longer in date.";
  return [order, reviewerNote].filter(Boolean).join(" ");
}

export function PrescriptionList({ requests, failed }: { requests?: PrescriptionRequest[] | null; failed: boolean }) {
  if (!requests) return failed ? null : <div role="status" aria-label="Loading" className="skeleton mt-4 h-32" />;
  if (requests.length === 0) {
    return (
      <p className={empty}>
        <FileText aria-hidden className="size-5 shrink-0" /> Prescriptions you send us will appear here.
      </p>
    );
  }
  return (
    <ul className="mt-4 grid gap-4 xl:grid-cols-2">
      {requests.map((request) => {
        const note = noteFor(request);
        return (
          <li key={request.id} className={cn(card, "flex flex-col gap-3")}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <p className="min-w-0 font-semibold">{request.productName}</p>
              <p className={statusPill[request.status]}>{labels[request.status]}</p>
            </div>
            <p className="text-sm text-ink-600">
              For {request.patientName}
              <span className="block">
                {request.reference}, {formatDate(request.createdAt)}
              </span>
            </p>
            {note && <p className="text-sm">{note}</p>}
            {request.remainingQuantity > 0 && request.productSlug && (
              <ButtonLink href={`/product/${request.productSlug}`} size="sm" className="mt-auto sm:self-start">
                Order now
              </ButtonLink>
            )}
          </li>
        );
      })}
    </ul>
  );
}

"use client";

import { Star } from "lucide-react";
import { adminHttp } from "@/lib/api/admin";
import { formatDate, formatDateTime } from "@/lib/format";
import { useCan } from "@/store/admin";
import type { AdminReview, ContactMessage, Subscriber } from "@/types/admin";
import { ResourceList } from "../ResourceList";
import { ActionButton, DeleteButton } from "../RowActions";
import { Pill } from "../ui";
import { yesNo } from "./products";

export function ReviewsScreen() {
  const can = useCan();
  return (
    <ResourceList<AdminReview>
      title="Reviews"
      noun="review"
      path="/admin/reviews/"
      searchHint="Product, customer or text"
      filters={[
        { name: "is_visible", label: "In the shop", options: yesNo("Shown", "Hidden") },
        { name: "rating", label: "Rating", options: [5, 4, 3, 2, 1].map((stars) => ({ value: String(stars), label: stars === 1 ? "1 star" : `${stars} stars` })) },
      ]}
      columns={[
        {
          header: "Review",
          cell: (row) => (
            <div className="max-w-xl">
              <span className="flex flex-wrap items-center gap-x-3">
                <span className="font-semibold">{row.productName}</span>
                <span className="inline-flex items-center gap-1 text-sm">
                  <Star aria-hidden className="size-4 fill-star text-star" />
                  {row.rating} <span className="sr-only">out of 5</span>
                </span>
              </span>
              <span className="block break-words text-a-muted">{row.comment || "No comment"}</span>
            </div>
          ),
        },
        { header: "Customer", cell: (row) => row.customer?.fullName ?? "Sample" },
        { header: "Date", cell: (row) => <span className="whitespace-nowrap">{formatDate(row.createdAt)}</span> },
        { header: "In the shop", cell: (row) => <Pill label={row.isVisible ? ["Shown", "good"] : ["Hidden", "quiet"]} /> },
        {
          header: "Actions",
          actions: true,
          cell: (row, reload) => (
            <>
              {can("reviews.change_review") && (
                <ActionButton
                  label={row.isVisible ? "Hide" : "Show"}
                  describe={`${row.isVisible ? "Hide" : "Show"} review of ${row.productName}`}
                  run={() => adminHttp.patch(`/admin/reviews/${row.id}/`, { isVisible: !row.isVisible })}
                  done={row.isVisible ? "Review hidden" : "Review shown"}
                  onDone={reload}
                />
              )}
              {can("reviews.delete_review") && <DeleteButton path={`/admin/reviews/${row.id}/`} name={`this review of ${row.productName}`} onDone={reload} />}
            </>
          ),
        },
      ]}
    />
  );
}

export function MessagesScreen() {
  const can = useCan();
  return (
    <ResourceList<ContactMessage>
      title="Messages"
      noun="message"
      path="/admin/messages/"
      searchHint="Name, email or text"
      filters={[{ name: "is_resolved", label: "Status", options: yesNo("Resolved", "Open") }]}
      columns={[
        {
          header: "Message",
          cell: (row) => (
            <div className="max-w-2xl">
              <span className="font-semibold">{row.topic}</span>
              <p className="break-words whitespace-pre-line">{row.message}</p>
            </div>
          ),
        },
        {
          header: "From",
          cell: (row) => (
            <>
              <span className="block">{row.name}</span>
              <a href={`mailto:${row.email}?subject=${encodeURIComponent(`Re: ${row.topic}`)}`} className="text-sm break-all text-a-accent underline underline-offset-2">
                {row.email}
              </a>
            </>
          ),
        },
        { header: "Received", cell: (row) => formatDateTime(row.createdAt) },
        { header: "Status", cell: (row) => <Pill label={row.isResolved ? ["Resolved", "good"] : ["Open", "warn"]} /> },
        {
          header: "Actions",
          actions: true,
          cell: (row, reload) =>
            can("pharmacy.change_contactmessage") && (
              <ActionButton
                label={row.isResolved ? "Reopen" : "Resolve"}
                describe={`${row.isResolved ? "Reopen" : "Resolve"} message from ${row.name}`}
                run={() => adminHttp.patch(`/admin/messages/${row.id}/`, { isResolved: !row.isResolved })}
                done={row.isResolved ? "Message reopened" : "Message resolved"}
                onDone={reload}
              />
            ),
        },
      ]}
    />
  );
}

export function SubscribersScreen() {
  const can = useCan();
  return (
    <ResourceList<Subscriber>
      title="Newsletter"
      noun="subscriber"
      path="/admin/subscribers/"
      searchHint="Email"
      columns={[
        { header: "Email", cell: (row) => <span className="font-semibold break-all">{row.email}</span> },
        { header: "Joined", cell: (row) => formatDateTime(row.createdAt) },
        {
          header: "Actions",
          actions: true,
          cell: (row, reload) =>
            can("pharmacy.delete_newslettersubscriber") && <DeleteButton path={`/admin/subscribers/${row.id}/`} name={row.email} onDone={reload} />,
        },
      ]}
    />
  );
}

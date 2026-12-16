"use client";

import { Star } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { FormError, TextArea } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import { submitReview } from "@/lib/api/actions";
import { errorText } from "@/lib/api/http";
import { account } from "@/store/account";
import { toast } from "@/store/toast";
import type { OrderItem } from "@/types/commerce";

/** Shown for products that were delivered and not reviewed yet. */
export function ReviewForm({ item }: { item: OrderItem }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (!open) {
    return (
      <Button variant="soft" size="sm" onClick={() => setOpen(true)} aria-label={`Write a review of ${item.productName}`}>
        Write a review
      </Button>
    );
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (rating === 0) {
      setError("Choose a number of stars");
      return;
    }
    setPending(true);
    try {
      await submitReview(item.productId, { rating, comment });
      toast.show("Thank you for your review");
      await account.loadOrders();
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setPending(false);
    }
  };

  return (
    <form noValidate onSubmit={submit} className="w-full space-y-4 rounded-card bg-surface p-5 ring-1 ring-line">
      <fieldset>
        <legend className="font-semibold">Your rating of {item.productName}</legend>
        <div className="mt-1 -ml-2 flex">
          {[1, 2, 3, 4, 5].map((value) => (
            <label
              key={value}
              className="grid size-11 place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-brand-600"
            >
              <input
                type="radio"
                name={`${id}-rating`}
                checked={rating === value}
                onChange={() => {
                  setRating(value);
                  setError("");
                }}
                className="sr-only"
              />
              <Star aria-hidden className={value <= rating ? "size-6 fill-star text-star" : "size-6 text-ink-600"} />
              <span className="sr-only">{value === 1 ? "1 star" : `${value} stars`}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextArea
        label="Your review"
        optional
        rows={3}
        maxLength={2000}
        hint="Shown on the product page with your first name."
        value={comment}
        onChange={(event) => setComment(event.target.value)}
      />
      <FormError>{error}</FormError>
      <div className="flex gap-3">
        <Button type="submit" size="sm" pending={pending}>
          Send review
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
          Not now
        </Button>
      </div>
    </form>
  );
}

"use client";

import { CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { FormError, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import { useForm } from "@/hooks/useForm";
import { subscribeToNewsletter } from "@/lib/api/actions";
import { email } from "@/lib/validation";

export function Newsletter() {
  const [subscribed, setSubscribed] = useState("");
  const { field, pending, formError, formRef, handleSubmit } = useForm({
    initial: { email: "" },
    rules: { email },
    onSubmit: async (values) => {
      await subscribeToNewsletter(values.email);
      setSubscribed(values.email);
    },
  });

  return (
    <section aria-labelledby="newsletter-heading" className="bg-brand-100">
      <div className="container-page grid gap-6 py-12 md:py-16 lg:grid-cols-2 lg:items-center lg:gap-16">
        <div>
          <h2 id="newsletter-heading" className="text-[1.75rem] leading-tight md:text-4xl">
            One useful email a month
          </h2>
          <p className="mt-2 max-w-md text-ink-600 md:text-lg">
            Seasonal health reminders, new arrivals and offers. Unsubscribe whenever you like.
          </p>
        </div>
        <div aria-live="polite">
          {subscribed ? (
            <p className="flex items-center gap-3 rounded-card bg-white p-5 text-lg">
              <CircleCheck aria-hidden className="size-6 shrink-0 text-brand-600" />
              <span>
                You are on the list. We will write to <strong className="break-all">{subscribed}</strong>.
              </span>
            </p>
          ) : (
            <form ref={formRef} onSubmit={handleSubmit} noValidate>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <TextField label="Email address" type="email" autoComplete="email" inputMode="email" className="flex-1" {...field("email")} />
                <Button type="submit" pending={pending} className="sm:mt-[1.875rem]">
                  Subscribe
                </Button>
              </div>
              <FormError>{formError}</FormError>
              <p className="mt-3 text-sm text-ink-600">
                We only use your email for this newsletter. See our{" "}
                <Link href="/privacy" className="font-semibold text-brand-700 underline underline-offset-2">
                  privacy policy
                </Link>
                .
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

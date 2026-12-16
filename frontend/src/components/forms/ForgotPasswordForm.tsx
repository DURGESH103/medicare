"use client";

import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useForm } from "@/hooks/useForm";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import { requestPasswordReset } from "@/lib/api/actions";
import { email } from "@/lib/validation";
import { FormError, TextField } from "./fields";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState("");
  useResetOnLeave(() => setSentTo(""));
  const { field, pending, formError, formRef, handleSubmit } = useForm({
    initial: { email: "" },
    rules: { email },
    onSubmit: async (values) => {
      await requestPasswordReset(values.email);
      setSentTo(values.email);
    },
  });

  if (sentTo) {
    return (
      <div role="status">
        <p className="rounded-card bg-brand-50 p-5">
          If <strong className="break-all">{sentTo}</strong> has an account, a reset link is on its way.
        </p>
        <ButtonLink href="/login" variant="secondary" className="mt-5">
          Back to sign in
        </ButtonLink>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
      <TextField label="Email address" type="email" autoComplete="email" {...field("email")} />
      <FormError>{formError}</FormError>
      <Button type="submit" size="lg" pending={pending} className="w-full">
        Send reset link
      </Button>
    </form>
  );
}

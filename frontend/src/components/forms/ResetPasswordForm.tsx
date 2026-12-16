"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useForm } from "@/hooks/useForm";
import { confirmPasswordReset } from "@/lib/api/actions";
import { password } from "@/lib/validation";
import { session } from "@/store/session";
import { toast } from "@/store/toast";
import { FormError, TextField } from "./fields";

/** Opened from the emailed link, which carries its one-time code after the #. */
export function ResetPasswordForm() {
  const router = useRouter();
  const { field, pending, formError, formRef, handleSubmit } = useForm({
    initial: { password: "" },
    rules: { password },
    onSubmit: async (values) => {
      const link = new URLSearchParams(window.location.hash.slice(1));
      const [uid, token] = [link.get("uid"), link.get("token")];
      if (!uid || !token) throw new Error("This link is incomplete. Open it again from the email we sent you.");
      await confirmPasswordReset({ uid, token, password: values.password });
      session.forget();
      toast.show("Password changed. Sign in with your new one.");
      router.push("/login");
    },
  });

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
      <TextField label="New password" type="password" autoComplete="new-password" hint="At least 8 characters" {...field("password")} />
      <FormError>{formError}</FormError>
      <Button type="submit" size="lg" pending={pending} className="w-full">
        Save new password
      </Button>
      <p>
        <Link href="/forgot-password" className="font-semibold text-brand-700 underline underline-offset-2 hover:text-ink-900">
          Ask for a new link
        </Link>
      </p>
    </form>
  );
}

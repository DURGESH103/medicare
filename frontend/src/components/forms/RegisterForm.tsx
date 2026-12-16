"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useForm } from "@/hooks/useForm";
import { nextPath } from "@/lib/next-path";
import { email, password, required } from "@/lib/validation";
import { session } from "@/store/session";
import { FormError, TextField } from "./fields";

const link = "font-semibold text-brand-700 underline underline-offset-2 hover:text-ink-900";

export function RegisterForm() {
  const router = useRouter();
  const { field, pending, formError, formRef, handleSubmit } = useForm({
    initial: { fullName: "", email: "", password: "" },
    rules: { fullName: required("Enter your name"), email, password },
    onSubmit: async (values) => {
      await session.register(values);
      router.push(nextPath("/account"));
    },
  });

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
      <TextField label="Full name" autoComplete="name" {...field("fullName")} />
      <TextField label="Email address" type="email" autoComplete="email" {...field("email")} />
      <TextField label="Password" type="password" autoComplete="new-password" hint="At least 8 characters" {...field("password")} />
      <FormError>{formError}</FormError>
      <Button type="submit" size="lg" pending={pending} className="w-full">
        Create account
      </Button>
      <p className="text-sm text-ink-600">
        By creating an account you agree to our{" "}
        <Link href="/terms" className={link}>
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className={link}>
          privacy policy
        </Link>
        .
      </p>
      <p>
        Already registered?{" "}
        <Link href="/login" className={link}>
          Sign in
        </Link>
      </p>
    </form>
  );
}

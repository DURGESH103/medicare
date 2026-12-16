"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useForm } from "@/hooks/useForm";
import { nextPath } from "@/lib/next-path";
import { email, required } from "@/lib/validation";
import { session } from "@/store/session";
import { FormError, TextField } from "./fields";

const link = "font-semibold text-brand-700 underline underline-offset-2 hover:text-ink-900";

export function LoginForm() {
  const router = useRouter();
  const { field, pending, formError, formRef, handleSubmit } = useForm({
    initial: { email: "", password: "" },
    rules: { email, password: required("Enter your password") },
    onSubmit: async (values) => {
      await session.signIn(values);
      router.push(nextPath("/account"));
    },
  });

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
      <TextField label="Email address" type="email" autoComplete="email" {...field("email")} />
      <TextField label="Password" type="password" autoComplete="current-password" {...field("password")} />
      <FormError>{formError}</FormError>
      <Button type="submit" size="lg" pending={pending} className="w-full">
        Sign in
      </Button>
      <p className="flex flex-wrap justify-between gap-x-6 gap-y-3">
        <Link href="/register" className={link}>
          Create an account
        </Link>
        <Link href="/forgot-password" className={link}>
          Forgot your password?
        </Link>
      </p>
    </form>
  );
}

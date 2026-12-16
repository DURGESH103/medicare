"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { siteConfig } from "@/config/site";
import { nextPath } from "@/lib/next-path";
import { adminSession, useStaff } from "@/store/admin";
import { ThemeToggle } from "./AdminShell";
import { Form, TextField } from "./form";

const HOME = "/admin/dashboard";

export function AdminLogin() {
  const router = useRouter();
  const staff = useStaff();

  const unknown = staff === undefined;
  useEffect(() => {
    // Someone already signed in goes straight on. If this fails they simply see the form.
    if (unknown) adminSession.restore().catch(() => undefined);
  }, [unknown]);

  useEffect(() => {
    if (!staff) return;
    const next = nextPath(HOME);
    router.replace(next.startsWith("/admin/") && !next.startsWith("/admin/login") ? next : HOME);
  }, [staff, router]);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-12">
      <div className="mb-6 flex items-center justify-between">
        <p className="flex items-center gap-2.5">
          <span className="grid size-11 place-items-center rounded-xl bg-a-side">
            <LogoMark inverse className="size-8" />
          </span>
          <span className="font-display text-xl font-extrabold">{siteConfig.name}</span>
        </p>
        <ThemeToggle />
      </div>
      <div className="rounded-xl bg-a-surface p-6 ring-1 ring-a-line sm:p-8">
        <h1 className="text-2xl">Admin sign in</h1>
        <p className="mt-1 mb-6 text-a-muted">For pharmacy staff only.</p>
        <Form
          submitLabel="Sign in"
          onSubmit={(data) => adminSession.signIn({ email: String(data.get("email")), password: String(data.get("password")) })}
        >
          <TextField name="email" label="Email address" type="email" autoComplete="username" required />
          <TextField name="password" label="Password" type="password" autoComplete="current-password" required />
        </Form>
      </div>
      <p className="mt-5 text-sm text-a-muted">
        Accounts are created by a superuser. If you forgot your password, ask them to set a new one.
      </p>
    </main>
  );
}

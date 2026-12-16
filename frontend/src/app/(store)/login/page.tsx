import type { Metadata } from "next";
import { AuthShell } from "@/components/forms/AuthShell";
import { LoginForm } from "@/components/forms/LoginForm";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default function LoginPage() {
  return (
    <AuthShell title="Sign in" description="See your orders and prescription requests.">
      <LoginForm />
    </AuthShell>
  );
}

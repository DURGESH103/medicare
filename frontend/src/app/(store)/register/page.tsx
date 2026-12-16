import type { Metadata } from "next";
import { AuthShell } from "@/components/forms/AuthShell";
import { RegisterForm } from "@/components/forms/RegisterForm";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function RegisterPage() {
  return (
    <AuthShell title="Create an account" description="Keep orders and prescription requests in one place.">
      <RegisterForm />
    </AuthShell>
  );
}

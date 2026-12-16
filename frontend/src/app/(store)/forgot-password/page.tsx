import type { Metadata } from "next";
import { AuthShell } from "@/components/forms/AuthShell";
import { ForgotPasswordForm } from "@/components/forms/ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Reset your password" description="Enter your email and we will send you a link.">
      <ForgotPasswordForm />
    </AuthShell>
  );
}

import type { Metadata } from "next";
import { AuthShell } from "@/components/forms/AuthShell";
import { ResetPasswordForm } from "@/components/forms/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Choose a new password" description="You will be signed out on every device.">
      <ResetPasswordForm />
    </AuthShell>
  );
}

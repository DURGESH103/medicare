import { UserRound } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

interface SignInPromptProps {
  title: string;
  description: string;
  /** Page to return to afterwards. */
  next: string;
}

export function SignInPrompt({ title, description, next }: SignInPromptProps) {
  const query = `?next=${encodeURIComponent(next)}`;
  return (
    <EmptyState icon={UserRound} title={title} description={description}>
      <ButtonLink href={`/login${query}`}>Sign in</ButtonLink>
      <ButtonLink href={`/register${query}`} variant="secondary">
        Create an account
      </ButtonLink>
    </EmptyState>
  );
}

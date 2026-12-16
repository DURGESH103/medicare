import { Compass } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export function NotFoundMessage() {
  return (
    <EmptyState
      icon={Compass}
      headingLevel="h1"
      title="We can't find that page"
      description="It may have moved, or the product may no longer be stocked. Try searching from the top of the page."
    >
      <ButtonLink href="/shop">Browse the shop</ButtonLink>
      <ButtonLink href="/" variant="secondary">
        Go to the homepage
      </ButtonLink>
    </EmptyState>
  );
}

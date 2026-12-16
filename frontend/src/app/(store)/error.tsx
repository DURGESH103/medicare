"use client";

import { RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Connect your error reporting service here.
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      icon={RefreshCw}
      headingLevel="h1"
      title="This page didn't load"
      description="Your cart is safe. Try again, and contact us if it keeps happening."
    >
      <Button onClick={retry}>Try again</Button>
      <ButtonLink href="/contact" variant="secondary">
        Contact us
      </ButtonLink>
    </EmptyState>
  );
}

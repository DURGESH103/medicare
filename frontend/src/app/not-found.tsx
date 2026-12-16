import { StoreShell } from "@/components/layout/StoreShell";
import { NotFoundMessage } from "@/components/ui/NotFoundMessage";

/** For addresses that match no page at all. */
export default function NotFound() {
  return (
    <StoreShell>
      <NotFoundMessage />
    </StoreShell>
  );
}

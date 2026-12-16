import { formatDateTime } from "@/lib/format";
import type { HistoryEntry } from "@/types/admin";
import type { Label } from "./labels";
import { Pill } from "./ui";

/** Every status so far, newest first, with who set it. */
export function History<Status extends string>({ entries, labels, automatic }: { entries: HistoryEntry<Status>[]; labels: Record<Status, Label>; automatic: string }) {
  if (entries.length === 0) return <p className="text-a-muted">Nothing recorded yet.</p>;
  return (
    <ol className="space-y-4">
      {[...entries].reverse().map((entry) => (
        <li key={entry.id}>
          <Pill label={labels[entry.status]} />
          <p className="mt-1 text-sm text-a-muted">
            {formatDateTime(entry.createdAt)}, {entry.changedBy || automatic}
          </p>
          {entry.note && <p className="mt-0.5 break-words">{entry.note}</p>}
        </li>
      ))}
    </ol>
  );
}

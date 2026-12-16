"use client";

import { useState } from "react";
import { adminHttp } from "@/lib/api/admin";
import { errorText } from "@/lib/api/http";
import { toast } from "@/store/toast";
import { Button } from "./ui";

interface ActionButtonProps {
  label: string;
  /** Read aloud instead, to tell the rows apart. */
  describe: string;
  danger?: boolean;
  confirm?: string;
  run: () => Promise<unknown>;
  done: string;
  onDone: () => void;
}

/** A small button in a table row that changes something straight away. */
export function ActionButton({ label, describe, danger, confirm, run, done, onDone }: ActionButtonProps) {
  const [pending, setPending] = useState(false);
  const click = async () => {
    if (confirm && !window.confirm(confirm)) return;
    setPending(true);
    try {
      await run();
      toast.show(done);
      onDone();
    } catch (error) {
      toast.show(errorText(error));
    } finally {
      setPending(false);
    }
  };
  return (
    <Button small variant={danger ? "danger" : "secondary"} pending={pending} onClick={click} aria-label={describe}>
      {label}
    </Button>
  );
}

export function DeleteButton({ path, name, onDone }: { path: string; name: string; onDone: () => void }) {
  return (
    <ActionButton
      label="Delete"
      describe={`Delete ${name}`}
      danger
      confirm={`Delete ${name}? This cannot be undone.`}
      run={() => adminHttp.delete(path)}
      done="Deleted"
      onDone={onDone}
    />
  );
}

"use client";

import { Download } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/Button";
import { install } from "@/store/install";

export function InstallButton(props: Pick<ComponentProps<typeof Button>, "className" | "variant" | "size">) {
  return (
    <Button {...props} onClick={() => void install.start()}>
      <Download aria-hidden className="size-5" />
      Install the app
    </Button>
  );
}

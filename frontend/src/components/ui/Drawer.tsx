"use client";

import { X } from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Shown in place of the title, which screen readers still hear. */
  header?: ReactNode;
  side?: "left" | "right";
  children: ReactNode;
  className?: string;
}

/**
 * Side panel built on the native <dialog>, which provides focus trapping,
 * Escape to close and an inert page behind it.
 */
export function Drawer({ open, onClose, title, header, side = "right", children, className }: DrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const offscreen = side === "right" ? "100%" : "-100%";

  useEffect(() => {
    if (open && !ref.current?.open) ref.current?.showModal();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-transparent backdrop:bg-transparent"
    >
      <AnimatePresence onExitComplete={() => ref.current?.close()}>
        {open && (
          <>
            <m.div
              key="backdrop"
              className="absolute inset-0 bg-ink-900/45"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
            />
            <m.div
              key="panel"
              className={cn(
                "absolute inset-y-0 flex w-[min(26rem,calc(100%-2.5rem))] flex-col bg-white shadow-float",
                side === "right" ? "right-0 rounded-l-panel" : "left-0 rounded-r-panel",
                className,
              )}
              initial={{ x: offscreen }}
              animate={{ x: 0 }}
              exit={{ x: offscreen }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex items-center justify-between border-b border-line py-3 pr-3 pl-5">
                {header ?? <h2 className="text-xl">{title}</h2>}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={`Close ${title.toLowerCase()}`}
                  className="grid size-11 place-items-center rounded-full hover:bg-brand-100"
                >
                  <X aria-hidden className="size-5" />
                </button>
              </div>
              {children}
            </m.div>
          </>
        )}
      </AnimatePresence>
    </dialog>
  );
}

"use client";

import { CircleCheck } from "lucide-react";
import { AnimatePresence, m } from "framer-motion";
import { toast, useToast } from "@/store/toast";

export function Toaster() {
  const current = useToast();
  return (
    <div
      role="status"
      className="on-dark pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-8"
    >
      <AnimatePresence mode="wait">
        {current && (
          <m.div
            key={current.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-full bg-ink-900 py-1.5 pr-2 pl-5 text-sm text-white shadow-float"
          >
            <CircleCheck aria-hidden className="size-5 shrink-0 text-brand-300" />
            <span className="py-2.5 pr-3">{current.message}</span>
            {current.action && (
              <button
                type="button"
                onClick={() => {
                  current.action?.onClick();
                  toast.dismiss();
                }}
                className="min-h-11 shrink-0 rounded-full bg-white/12 px-4 font-semibold hover:bg-white/20"
              >
                {current.action.label}
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

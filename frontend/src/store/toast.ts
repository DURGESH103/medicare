import { createStore, useStore } from "./create-store";

export interface Toast {
  id: number;
  message: string;
  action?: { label: string; onClick: () => void };
}

const VISIBLE_MS = 4000;
const toastStore = createStore<Toast | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
let nextId = 1;

export const toast = {
  show(message: string, action?: Toast["action"]) {
    clearTimeout(timer);
    toastStore.set({ id: nextId++, message, action });
    timer = setTimeout(() => toastStore.set(null), VISIBLE_MS);
  },
  dismiss() {
    clearTimeout(timer);
    toastStore.set(null);
  },
};

export const useToast = () => useStore(toastStore);

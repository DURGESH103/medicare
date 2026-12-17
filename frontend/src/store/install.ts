/** Installing the shop as an app on this device. */
import { createStore, useStore } from "./create-store";

/** Not yet in TypeScript's own types. Only Chrome, Edge and similar browsers send it. */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface Window {
    installPrompt?: InstallPromptEvent;
  }
}

const guideStore = createStore(false);
export const useInstallGuide = () => useStore(guideStore);

export const install = {
  /** Opens the browser's own question, or shows the steps where the browser has none. */
  async start() {
    const event = window.installPrompt;
    if (!event) return guideStore.set(true);
    // Each event can be used once. If the answer is no, the next press shows the steps.
    delete window.installPrompt;
    await event.prompt();
  },
  closeGuide: () => guideStore.set(false),
};

"use client";

import { useEffect } from "react";
import { Drawer } from "@/components/ui/Drawer";
import { siteConfig } from "@/config/site";
import { install, useInstallGuide } from "@/store/install";

interface Steps {
  device: string;
  steps: string[];
}

function stepsForThisDevice(): Steps {
  const agent = navigator.userAgent;
  // iPads say they are Macs, but Macs have no touch screen.
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1)) {
    return {
      device: "On your iPhone or iPad",
      steps: ["Press the Share button, a square with an arrow pointing up.", "Scroll down and choose “Add to Home Screen”.", "Press “Add”."],
    };
  }
  if (/Android/.test(agent)) {
    return {
      device: "On your Android phone or tablet",
      steps: ["Open the browser’s menu, the three dots or lines.", "Choose “Install app” or “Add to Home screen”.", "Press “Install” or “Add”."],
    };
  }
  if (/Macintosh/.test(agent) && /Safari/.test(agent) && !/Chrome|Firefox/.test(agent)) {
    return { device: "On your Mac", steps: ["Open the File menu at the top of the screen.", "Choose “Add to Dock”.", "Press “Add”."] };
  }
  if (/Firefox/.test(agent)) {
    return {
      device: "On your computer",
      steps: ["Open this website in Chrome or Edge. Firefox may not be able to install it.", "Press “Install the app” again."],
    };
  }
  return {
    device: "On your computer",
    steps: ["Look for the install symbol at the right end of the address bar.", "If you do not see it, open the browser’s menu and look for “Install”, sometimes under “Cast, save and share” or “Apps”.", "Press “Install”."],
  };
}

function Guide() {
  const { device, steps } = stepsForThisDevice();
  return (
    <div className="flex-1 overflow-y-auto p-5 pb-8">
      <p className="text-ink-600">
        Add {siteConfig.name} to your device and open it like any other app. It is free and takes almost no space.
      </p>
      <h3 className="mt-6 text-lg">{device}</h3>
      <ol className="mt-3 space-y-4">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3.5">
            <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700">
              {index + 1}
            </span>
            <span className="pt-1">{step}</span>
          </li>
        ))}
      </ol>
      <p className="mt-6 rounded-card bg-surface p-4 text-sm text-ink-600 ring-1 ring-line">
        Already installed? Look for {siteConfig.name} among your apps.
      </p>
    </div>
  );
}

/** Also starts the service worker, see app/sw.js. */
export function InstallGuide() {
  const open = useInstallGuide();

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      // The shop works without it, for example in a private window that does not allow it.
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  return (
    <Drawer open={open} onClose={install.closeGuide} title="Install the app">
      <Guide />
    </Drawer>
  );
}

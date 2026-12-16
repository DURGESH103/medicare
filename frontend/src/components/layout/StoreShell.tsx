import type { ReactNode } from "react";
import { SessionSync } from "@/components/account/SessionSync";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { MotionProvider } from "@/components/motion/MotionProvider";
import { Toaster } from "@/components/ui/Toaster";
import { AnnouncementBar } from "./AnnouncementBar";
import { Footer } from "./Footer";
import { MobileNavigation } from "./MobileNavigation";
import { Navbar } from "./Navbar";

/** Everything around a page of the shop. The admin dashboard uses none of it. */
export function StoreShell({ children }: { children: ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-white px-5 py-3 font-semibold shadow-float focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <MotionProvider>
        <AnnouncementBar />
        <Navbar />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <Footer />
        <MobileNavigation />
        <CartDrawer />
        <Toaster />
        <SessionSync />
      </MotionProvider>
    </>
  );
}

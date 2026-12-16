"use client";

import { useAnimate, useReducedMotion } from "framer-motion";
import { useEffect, type ReactNode } from "react";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
}

/**
 * Fades content up as it scrolls into view. Content is visible in the HTML and
 * only hidden once JavaScript confirms it is below the fold, so it never
 * disappears for crawlers, print, or visitors without JavaScript.
 */
export function Reveal({ children, delay = 0, className }: RevealProps) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const element = scope.current;
    if (reduceMotion || element.getBoundingClientRect().top < window.innerHeight) return;

    animate(element, { opacity: 0, y: 20 }, { duration: 0 });
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        animate(element, { opacity: 1, y: 0 }, { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] });
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      animate(element, { opacity: 1, y: 0 }, { duration: 0 });
    };
  }, [animate, delay, reduceMotion, scope]);

  return (
    <div ref={scope} className={className}>
      {children}
    </div>
  );
}

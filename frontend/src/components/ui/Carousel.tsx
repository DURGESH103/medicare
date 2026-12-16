"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

interface CarouselProps {
  children: ReactNode;
  /** Describes the contents, e.g. "Best sellers". */
  label: string;
  header: ReactNode;
}

/** Native scroll-snap row: swipe on touch, arrow buttons for mouse and keyboard. */
export function Carousel({ children, label, header }: CarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () =>
      setEdges({
        start: element.scrollLeft <= 4,
        end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 4,
      });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, []);

  const scroll = (direction: 1 | -1) =>
    track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: "smooth" });

  const arrow =
    "grid size-12 place-items-center rounded-full ring-1 ring-inset ring-line-strong transition-colors hover:bg-brand-100 disabled:text-ink-300 disabled:ring-line disabled:hover:bg-transparent";

  return (
    <>
      <div className="flex items-end justify-between gap-6">
        {header}
        <div className="mb-10 hidden gap-2 md:flex">
          <button type="button" className={arrow} disabled={edges.start} onClick={() => scroll(-1)} aria-label={`Previous ${label.toLowerCase()}`}>
            <ArrowLeft aria-hidden className="size-5" />
          </button>
          <button type="button" className={arrow} disabled={edges.end} onClick={() => scroll(1)} aria-label={`More ${label.toLowerCase()}`}>
            <ArrowRight aria-hidden className="size-5" />
          </button>
        </div>
      </div>
      <ul
        ref={track}
        aria-label={label}
        className="snap-row -mx-5 scroll-px-5 gap-4 px-5 pt-1 pb-2 md:-mx-8 md:mr-[calc((min(100vw,82rem)-100vw)/2-2rem)] md:scroll-px-8 md:gap-6 md:px-8"
      >
        {children}
      </ul>
    </>
  );
}

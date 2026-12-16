"use client";

import { useState, type PointerEvent } from "react";
import { siteConfig } from "@/config/site";
import { formatPrice, pluralise } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Dashboard } from "@/types/admin";

type Day = NonNullable<Dashboard["sales"]>[number];

const compact = new Intl.NumberFormat(siteConfig.locale, { style: "currency", currency: siteConfig.currency, notation: "compact" });
const dayFormat = new Intl.DateTimeFormat(siteConfig.locale, { day: "numeric", month: "short", timeZone: "UTC" });
const formatDay = (date: string) => dayFormat.format(new Date(`${date}T00:00:00Z`));

/** A round number at or above the largest value, that splits into four even steps. */
function niceMax(largest: number) {
  const step = Math.max(largest, 4) / 4;
  const size = 10 ** Math.floor(Math.log10(step));
  return (([1, 2, 2.5, 5, 10].find((factor) => factor * size >= step) ?? 10) * size * 4);
}

/** Value of the orders placed each day. One series, so the card's title names it. */
export function SalesChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = niceMax(Math.max(...days.map(({ amount }) => amount)));
  const ticks = [4, 3, 2, 1, 0].map((step) => (top / 4) * step);
  const formatTick = (value: number) => (top < 10_000 ? formatPrice(value) : compact.format(value));
  const total = days.reduce((sum, { amount }) => sum + amount, 0);
  const orders = days.reduce((sum, day) => sum + day.orders, 0);
  const shown = active === null ? undefined : days[active];
  const labelled = days.length <= 7 ? days.map((_, index) => index) : [0, 1, 2, 3, 4].map((part) => Math.round((part * (days.length - 1)) / 4));

  const point = (event: PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const index = Math.floor(((event.clientX - left) / width) * days.length);
    setActive(Math.min(Math.max(index, 0), days.length - 1));
  };

  return (
    <div>
      <p className="font-display text-3xl font-bold">{formatPrice(total)}</p>
      <p className="text-sm text-a-muted">
        {pluralise(orders, "order")} in {days.length} days, not counting cancelled ones
      </p>
      <div className="mt-5 grid grid-cols-[auto_1fr] gap-x-3">
        <div aria-hidden className="relative h-52 min-w-9 text-right text-[0.8125rem] text-a-muted tabular-nums">
          <span className="invisible">{formatTick(top)}</span>
          {ticks.map((tick, index) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2" style={{ top: `${index * 25}%` }}>
              {formatTick(tick)}
            </span>
          ))}
        </div>
        <div
          role="img"
          aria-label={`Sales per day from ${formatDay(days[0].date)} to ${formatDay(days[days.length - 1].date)}. The table below has every figure.`}
          className="relative h-52 touch-pan-y"
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={() => setActive(null)}
        >
          {ticks.map((tick, index) => (
            <div key={tick} className={cn("absolute inset-x-0 h-px", index === 4 ? "bg-a-control" : "bg-a-line")} style={{ top: `${index * 25}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end">
            {days.map(({ date, amount }, index) => (
              <div key={date} className="flex h-full flex-1 items-end justify-center px-px">
                <div
                  className={cn("w-full max-w-6 rounded-t bg-a-chart transition-opacity", active !== null && active !== index && "opacity-45")}
                  style={{ height: `${(amount / top) * 100}%`, minHeight: amount ? 2 : 0 }}
                />
              </div>
            ))}
          </div>
          {shown && active !== null && (
            <div
              className="pointer-events-none absolute -top-2 z-10 rounded-lg bg-a-text px-3 py-2 text-sm whitespace-nowrap text-a-surface shadow-float"
              style={active < days.length / 2 ? { left: `${((active + 1) / days.length) * 100}%` } : { right: `${(1 - active / days.length) * 100}%` }}
            >
              <p className="font-bold">{formatPrice(shown.amount)}</p>
              <p>
                {formatDay(shown.date)}, {pluralise(shown.orders, "order")}
              </p>
            </div>
          )}
        </div>
        <div aria-hidden className="relative col-start-2 mt-2 h-5 text-[0.8125rem] text-a-muted">
          {labelled.map((index, position) => {
            const edge = days.length > 7 && (position === 0 ? "left-0" : position === labelled.length - 1 && "right-0");
            return (
              <span
                key={index}
                className={cn("absolute whitespace-nowrap", edge || "-translate-x-1/2", position % 2 === 1 && "max-sm:hidden")}
                style={edge ? undefined : { left: `${((index + 0.5) / days.length) * 100}%` }}
              >
                {formatDay(days[index].date)}
              </span>
            );
          })}
        </div>
      </div>
      <details className="mt-4">
        <summary className="w-fit text-sm font-semibold text-a-accent">Show as a table</summary>
        <div tabIndex={0} role="region" aria-label="Sales per day" className="mt-2 max-h-64 overflow-y-auto rounded-lg ring-1 ring-a-line">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 bg-a-raised">
              <tr>
                <th scope="col" className="px-4 py-2 font-semibold">
                  Day
                </th>
                <th scope="col" className="px-4 py-2 text-right font-semibold">
                  Orders
                </th>
                <th scope="col" className="px-4 py-2 text-right font-semibold">
                  Sales
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {[...days].reverse().map((day) => (
                <tr key={day.date} className="border-t border-a-line">
                  <td className="px-4 py-1.5">{formatDay(day.date)}</td>
                  <td className="px-4 py-1.5 text-right">{day.orders}</td>
                  <td className="px-4 py-1.5 text-right">{formatPrice(day.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

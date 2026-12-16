"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { shopHref } from "@/lib/shop-query";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  defaultValue?: string;
  className?: string;
  onSearch?: () => void;
}

/** A real form, so it still works before JavaScript has loaded. */
export function SearchBar({ defaultValue = "", className, onSearch }: SearchBarProps) {
  const [value, setValue] = useState(defaultValue);
  const router = useRouter();
  const id = useId();

  return (
    <form
      role="search"
      action="/shop"
      className={cn("relative", className)}
      onSubmit={(event) => {
        event.preventDefault();
        router.push(shopHref({ q: value.trim() }));
        onSearch?.();
      }}
    >
      <label htmlFor={id} className="sr-only">
        Search products
      </label>
      <input
        id={id}
        name="q"
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Search products"
        maxLength={80}
        className="h-12 w-full rounded-full bg-surface pr-14 pl-5 text-base ring-1 ring-inset ring-line transition-shadow placeholder:text-ink-600 hover:ring-line-strong focus:bg-white focus:ring-2 focus:ring-brand-600 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      <button
        type="submit"
        aria-label="Search"
        className="absolute top-0.5 right-0.5 grid size-11 place-items-center rounded-full text-brand-700 hover:bg-brand-100"
      >
        <Search aria-hidden className="size-5" />
      </button>
    </form>
  );
}

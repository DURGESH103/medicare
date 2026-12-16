"use client";

import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import { pluralise } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Page } from "@/types/admin";
import { DataTable, type Column } from "./DataTable";
import { controlClass } from "./form";
import { Alert, Button, Card, PageHeading, Waiting } from "./ui";

const PAGE_SIZE = 20;
const TYPING_PAUSE_MS = 350;

export interface Filter {
  name: string;
  label: string;
  /** Leave out for a date. */
  options?: { value: string; label: string }[];
}

interface ResourceListProps<T> {
  title: string;
  /** One row, such as "order". */
  noun: string;
  nounPlural?: string;
  path: string;
  /** What the search box looks through. */
  searchHint: string;
  filters?: Filter[];
  columns: Column<T>[];
  /** Buttons beside the title. */
  actions?: ReactNode | ((reload: () => void) => ReactNode);
}

/** A page with a search box, filters and a table. The address holds them, so Back and links work. */
export function ResourceList<T extends { id: number }>({ title, noun, nounPlural = `${noun}s`, path, searchHint, filters = [], columns, actions }: ResourceListProps<T>) {
  const router = useRouter();
  const params = useSearchParams();
  const id = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const query = new URLSearchParams();
  for (const name of ["search", "page", ...filters.map((filter) => filter.name)]) {
    const value = params.get(name);
    if (value) query.set(name, value);
  }
  const { data, error, status, loading, reload } = useAdminData<Page<T>>(`${path}?${query}`);

  const change = (name: string, value: string) => {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== "page") next.delete("page");
    router.replace(next.size ? `?${next}` : "?", { scroll: name === "page" });
  };

  const search = params.get("search") ?? "";
  useEffect(() => {
    // Follows Back and Clear without disturbing someone who is typing.
    if (searchRef.current && searchRef.current !== document.activeElement) searchRef.current.value = search;
  }, [search]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const page = Number(params.get("page")) || 1;
  const pages = data ? Math.max(1, Math.ceil(data.count / PAGE_SIZE)) : 1;
  const missing = status === 404 && page > 1; // the last row of the last page was removed
  useEffect(() => {
    if (missing) router.replace(window.location.pathname);
  }, [missing, router]);

  const filtered = filters.some(({ name }) => params.get(name)) || search;

  return (
    <>
      <PageHeading title={title}>{typeof actions === "function" ? actions(reload) : actions}</PageHeading>
      <Card flush>
        <div role="search" aria-label={title} className="flex flex-wrap items-end gap-3 border-b border-a-line p-4 sm:px-5">
          <div className="min-w-0 flex-1 basis-64">
            <label htmlFor={`${id}-search`} className="mb-1 block text-sm font-semibold">
              Search
            </label>
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-a-muted" />
              <input
                ref={searchRef}
                id={`${id}-search`}
                type="search"
                defaultValue={search}
                placeholder={searchHint}
                onChange={(event) => {
                  const { value } = event.target;
                  clearTimeout(timer.current);
                  timer.current = setTimeout(() => change("search", value.trim()), TYPING_PAUSE_MS);
                }}
                className={cn(controlClass, "h-11 pl-9")}
              />
            </div>
          </div>
          {filters.map(({ name, label, options }) => (
            <div key={name} className="max-sm:flex-1 max-sm:basis-36">
              <label htmlFor={`${id}-${name}`} className="mb-1 block text-sm font-semibold">
                {label}
              </label>
              {options ? (
                <select id={`${id}-${name}`} value={params.get(name) ?? ""} onChange={(event) => change(name, event.target.value)} className={cn(controlClass, "h-11 sm:w-auto sm:max-w-52")}>
                  <option value="">All</option>
                  {options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input id={`${id}-${name}`} type="date" value={params.get(name) ?? ""} onChange={(event) => change(name, event.target.value)} className={cn(controlClass, "h-11 sm:w-auto")} />
              )}
            </div>
          ))}
          {filtered && (
            <Button
              variant="quiet"
              onClick={() => {
                clearTimeout(timer.current);
                if (searchRef.current) searchRef.current.value = "";
                router.replace(window.location.pathname, { scroll: false });
              }}
            >
              Clear
            </Button>
          )}
        </div>
        {error && data && (
          <div className="p-4">
            <Alert>{error}</Alert>
          </div>
        )}
        {data ? (
          <div aria-busy={loading} className={cn("transition-opacity", loading && "opacity-55")}>
            <DataTable
              caption={title}
              rows={data.results}
              columns={columns}
              reload={reload}
              empty={filtered ? `No ${nounPlural} match. Try another search or filter.` : `No ${nounPlural} yet.`}
            />
          </div>
        ) : (
          <div className="p-5">
            <Waiting error={error} onRetry={reload} />
          </div>
        )}
        {data && (
          <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-t border-a-line px-5 py-2 text-sm text-a-muted">
            <p role="status">{pluralise(data.count, noun, nounPlural)}</p>
            {pages > 1 && (
              <nav aria-label="Pages" className="flex items-center gap-2">
                <Button variant="secondary" small disabled={page <= 1} onClick={() => change("page", page > 2 ? String(page - 1) : "")} aria-label="Previous page">
                  <ChevronLeft aria-hidden className="size-4" />
                </Button>
                <span>
                  Page {page} of {pages}
                </span>
                <Button variant="secondary" small disabled={page >= pages} onClick={() => change("page", String(page + 1))} aria-label="Next page">
                  <ChevronRight aria-hidden className="size-4" />
                </Button>
              </nav>
            )}
          </div>
        )}
      </Card>
    </>
  );
}

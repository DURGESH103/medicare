/** Where to go after signing in: the page in `?next=`, if it is on this site. */
export function nextPath(fallback: string): string {
  const next = new URLSearchParams(window.location.search).get("next");
  if (!next) return fallback;
  const url = new URL(next, window.location.origin);
  return url.origin === window.location.origin ? url.pathname + url.search : fallback;
}

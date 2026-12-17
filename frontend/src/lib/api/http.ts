/** Base URL of the Django REST API. */
export const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");

const isBrowser = typeof window !== "undefined";
const LOOPBACK = ["localhost", "127.0.0.1"];

/**
 * The browser calls a hosted API through this site's own address; see the
 * rewrites in next.config.ts. In development it calls Django by whichever name
 * this page was opened with, because browsers treat localhost and 127.0.0.1 as
 * different sites and will not share sign-in cookies between them.
 */
function requestUrl(path: string): string {
  const url = new URL(apiUrl + path);
  if (isBrowser) {
    if (!LOOPBACK.includes(url.hostname)) return url.pathname + url.search;
    if (LOOPBACK.includes(window.location.hostname)) url.hostname = window.location.hostname;
  }
  return url.href;
}

/** Django returns uploads as /media/... paths on its own host. */
export const mediaUrl = (path: string) => new URL(path, apiUrl).href;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Messages by field, in Django's snake_case names. */
    readonly errors: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Please try again.";

type Json = null | string | number | boolean | Json[] | { [key: string]: Json };

function renameKeys(value: Json, rename: (key: string) => string): Json {
  if (Array.isArray(value)) return value.map((item) => renameKeys(item, rename));
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [rename(key), renameKeys(item, rename)]));
}

/** Django uses snake_case; the frontend uses camelCase. */
const toCamel = (key: string) => key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
const toSnake = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

interface ClientOptions {
  /** Endpoint that renews the session cookies. */
  refreshPath: string;
  /** These answer 401 for their own reasons, so a 401 does not mean the session expired. */
  ownAnswers: RegExp;
}

/**
 * Sign-in tokens live in HttpOnly cookies that Django sets and the browser
 * sends. No token is ever readable or stored by this code. The shop and the
 * admin dashboard each have their own client, because their sessions are separate.
 */
export function createClient({ refreshPath, ownAnswers }: ClientOptions) {
  let onExpired = () => {};
  let renewal: Promise<boolean> | undefined;

  /** Renews the session cookies. One at a time, because each refresh token works once. */
  function renewSession(): Promise<boolean> {
    const renew = async () => {
      // keepalive: leaving the page halfway must not lose the new cookies, as the old ones no longer work.
      const response = await fetch(requestUrl(refreshPath), { method: "POST", credentials: "include", keepalive: true });
      if (response.status === 401) onExpired();
      return response.ok;
    };
    // Browser tabs share the cookies, so they also take turns.
    const inTurn = async () => (navigator.locks ? await navigator.locks.request(refreshPath, renew) : await renew());
    renewal ??= inTurn().finally(() => {
      renewal = undefined;
    });
    return renewal;
  }

  async function send(method: string, path: string, body?: object, canRenew = isBrowser, retries = 4): Promise<Response> {
    const isForm = body instanceof FormData;
    let response: Response;
    try {
      response = await fetch(requestUrl(path), {
        method,
        headers: { Accept: "application/json", ...(body && !isForm && { "Content-Type": "application/json" }) },
        body: isForm ? body : body && JSON.stringify(renameKeys(body as Json, toSnake)),
        ...(isBrowser && { credentials: "include" }),
      });
    } catch (error) {
      if (isBrowser) throw new ApiError(0, "We could not reach the pharmacy. Check your connection and try again.");
      // A build asks for many pages at once, and a small server may refuse some of them.
      if (method === "GET" && retries > 0) {
        await new Promise((resolve) => setTimeout(resolve, 250 * (5 - retries)));
        return send(method, path, body, canRenew, retries - 1);
      }
      throw new Error(`Could not reach the API at ${apiUrl}. Is the Django server running?`, { cause: error });
    }
    if (response.status === 401 && canRenew && !ownAnswers.test(path) && (await renewSession())) {
      return send(method, path, body, false);
    }
    if (!response.ok) {
      const data: { detail?: string; errors?: Record<string, unknown> } | null = await response.json().catch(() => null);
      throw new ApiError(response.status, data?.detail ?? "Something went wrong. Please try again.", data?.errors);
    }
    return response;
  }

  async function request<T>(method: string, path: string, body?: object): Promise<T> {
    const response = await send(method, path, body);
    return (response.status === 204 ? undefined : renameKeys(await response.json(), toCamel)) as T;
  }

  return {
    get: <T>(path: string) => request<T>("GET", path),
    post: <T>(path: string, body: object = {}) => request<T>("POST", path, body),
    patch: <T>(path: string, body: object) => request<T>("PATCH", path, body),
    delete: <T>(path: string) => request<T>("DELETE", path),
    /** For private files, which need the session to open. */
    blob: async (path: string) => (await send("GET", path)).blob(),
    /** Called when the session has ended and cannot be renewed. */
    onExpired(callback: () => void) {
      onExpired = callback;
    },
  };
}

/** The shop. The dashboard's client is in admin.ts. */
export const http = createClient({ refreshPath: "/accounts/token/refresh/", ownAnswers: /^\/accounts\/(?!profile|addresses)/ });

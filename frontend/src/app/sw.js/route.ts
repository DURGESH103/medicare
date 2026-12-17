import { siteConfig } from "@/config/site";
import { phoneHref } from "@/lib/format";

const escape = (text: string) => text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

/** Must work with nothing else loaded, so the styles are inside it. */
function offlinePage() {
  const { name, language, theme, contact } = siteConfig;
  return `<!doctype html>
<html lang="${language}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="${theme.ink}">
<title>You are offline | ${escape(name)}</title>
<style>
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; text-align: center; color: ${theme.ink}; font: 1.0625rem/1.6 ui-sans-serif, system-ui, sans-serif }
  main { max-width: 24rem; padding: 2rem }
  .mark { display: flex; width: 4.5rem; height: 2.34rem; margin: 0 auto 2.5rem; transform: rotate(-45deg); border-radius: 2rem; overflow: hidden }
  .mark i { flex: 1; background: ${theme.primary} } .mark i + i { background: ${theme.ink} }
  h1 { margin: 0; font-size: 1.75rem; line-height: 1.2 }
  button { margin: .75rem 0 1.25rem; min-height: 3rem; padding: 0 1.75rem; border: 0; border-radius: 2rem; background: ${theme.primary}; color: #fff; font: inherit; font-weight: 600; cursor: pointer }
  a { color: inherit; font-weight: 600 }
</style>
<main>
  <div class="mark" aria-hidden="true"><i></i><i></i></div>
  <h1>You are offline</h1>
  <p>Check your internet connection. This page opens again by itself when you are back online.</p>
  <button onclick="location.reload()">Try again</button>
  <p>Need help now? Call <a href="${phoneHref}">${escape(contact.phone)}</a></p>
</main>
<script>
  // "online" only means there is a network, so ask the shop itself until it answers.
  const check = () => fetch("/icon", { method: "HEAD", cache: "no-store" }).then(() => location.reload(), () => {});
  addEventListener("online", check);
  setInterval(check, 5000);
</script>
</html>`;
}

/**
 * The service worker: shows a page of our own when there is no internet. It
 * stores nothing else. Prices, stock, orders and prescriptions always come from
 * the server, and nothing private is left on a shared device.
 */
export function GET() {
  const script = `const page = ${JSON.stringify(offlinePage())};
addEventListener("install", () => skipWaiting());
addEventListener("activate", (event) => event.waitUntil(clients.claim()));
addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(
    fetch(event.request).catch(() => new Response(page, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } })),
  );
});
`;
  return new Response(script, {
    headers: { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-cache" },
  });
}

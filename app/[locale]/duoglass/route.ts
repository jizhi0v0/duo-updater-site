import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { localizedPath } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import { SITE } from "@/lib/site";

// Accept a repository such as .github, but never a dot-only path segment.
const GITHUB_REPOSITORY = /^https:\/\/github\.com\/[\w-]+\/\.*[\w-][\w.-]*\/?$/;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

// The editor owns its document, styles and React root. Keep it out of the
// site's layout and load its bundle only when someone follows the credit.
export async function GET(_request: Request, { params }: RouteContext<"/[locale]/duoglass">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const home = localizedPath(locale, "/");
  const repo = process.env.DUOGLASS_GITHUB_URL?.trim();
  const github = repo && GITHUB_REPOSITORY.test(repo) ? ` data-github="${repo}"` : "";

  return new Response(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>DuoGlass Playground</title>
    <meta name="description" content="Try the glass materials used in DuoUpdater. Adjust blur, tint and refraction, then export your settings as CSS or JSON.">
    <link rel="canonical" href="${new URL("/duoglass", SITE.url).href}">
    <link rel="icon" href="/duoglass/icon.svg">
    <link rel="stylesheet" href="/duoglass/main.css">
    <link rel="stylesheet" href="/duoglass/dark.css" id="dark">
    <script defer src="/duoglass/main.js"></script>
  </head>
  <body>
    <main id="root" data-home="${home}" data-home-label="${SITE.name}"${github}>
      <noscript>
        <h1>DuoGlass Playground</h1>
        <p>Enable JavaScript to edit the materials or <a href="${home}">return to ${SITE.name}</a>.</p>
      </noscript>
    </main>
  </body>
</html>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

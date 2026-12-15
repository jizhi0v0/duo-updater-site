import type { Metadata, ResolvingMetadata } from "next";

export const SITE = {
  name: "DuoUpdater",
  // The spelling people type when they read the name aloud. Only the home page's
  // WebSite structured data carries it, as Google's site-name guidance asks.
  alternateName: "Duo Updater",
  // This site's own source, as distinct from the app's. Both are public, and a
  // page that makes a point of the app being open source should not be a black
  // box itself.
  repo: "https://github.com/jizhi0v0/duo-updater-site",
  // Registered 2026-08-21 at Cloudflare. `.app` is HSTS-preloaded, so this is
  // https-only by force of the TLD, not just by preference.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://duoupdater.app",
  tagline:
    "A macOS menu-bar app that finds updates for the apps you already have, and installs them the way each app expects to be updated.",
} as const;

export async function contentMetadata(
  parent: ResolvingMetadata,
  title: string,
  description: string,
  alternates: { canonical: string; languages: Record<string, string> },
): Promise<Metadata> {
  const { openGraph } = await parent;
  return {
    title,
    description,
    alternates,
    openGraph: {
      type: "website",
      siteName: SITE.name,
      title: `${title} — ${SITE.name}`,
      description,
      url: alternates.canonical,
      images: openGraph?.images,
    },
  };
}

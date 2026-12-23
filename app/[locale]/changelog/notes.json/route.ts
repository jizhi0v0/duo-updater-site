import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";

import { routing } from "@/i18n/routing";
import { readReleases } from "@/lib/changelog";

export function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

// The demo fetches this prerendered history only when a visitor selects
// an older release. The public changelog uses the same rendered Markdown.
export async function GET(_request: Request, { params }: RouteContext<"/[locale]/changelog/notes.json">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return Response.json(await readReleases(locale));
}

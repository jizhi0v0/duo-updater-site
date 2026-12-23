import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { cacheLife } from "next/cache";

import releaseDates from "@/content/release-dates.json";
import { renderMarkdown } from "./markdown";
import { typeset } from "./typeset";

const dates: Record<string, string> = releaseDates;

export type ReleaseSummary = {
  version: string;
  date?: string;
};

export type ReleaseEntry = ReleaseSummary & {
  html: string;
  copyText: string;
  /** Set when the entry is the English original standing in for a translation. */
  lang?: "en";
};

export type ReleaseHistory = {
  current: ReleaseEntry;
  versions: ReleaseSummary[];
  changelog: string;
};

// SelfChangelogParser keeps categorized Markdown intact. Older notes copy
// as one item per paragraph, even if it was wrapped over several lines.
function copyText(markdown: string) {
  if (markdown.startsWith("### ")) return markdown;
  return markdown.split("\n\n")
    .map(block => block.split("\n").map(line => line.trim()).join(" ").trim())
    .filter(Boolean).map(item => "- " + item).join("\n");
}

// CHANGELOG.md opens with a note to whoever edits it, then one `## <version>`
// section per release, newest first. Only the sections are of interest here —
// the preamble is addressed to contributors, not to readers of this site. The
// translations have the same shape, with a preamble addressed to the app.
const SECTION = /^## +(\S+) *$/gm;

async function readSections(file: string): Promise<Map<string, string>> {
  const source = await readFile(join(process.cwd(), "content", file), "utf8");

  const starts: { version: string; index: number }[] = [];
  for (const match of source.matchAll(SECTION)) {
    starts.push({ version: match[1], index: match.index + match[0].length });
  }

  return new Map(
    starts.map(({ version, index }, i) => {
      const end = i + 1 < starts.length
        ? source.lastIndexOf("## ", starts[i + 1].index)
        : source.length;
      return [version, source.slice(index, end).trim()];
    }),
  );
}

/**
 * Every release, newest first, in `locale` where a translation exists. The
 * translations cover the recent versions only; older ones are the English
 * original, marked so — the same fallback the app's What's New window uses.
 * The English file decides which versions exist and their order.
 */
export async function readReleases(locale: string): Promise<ReleaseEntry[]> {
  "use cache";
  cacheLife("deploy");
  const english = await readSections("changelog.md");
  const translated = locale === "en" ? null : await readSections(`changelog/${locale}.md`);

  return Promise.all(
    [...english].map(async ([version, markdown]) => {
      const localized = translated?.get(version);
      const source = localized || markdown;
      const html = await renderMarkdown(source);
      return {
        version, date: dates[version], copyText: copyText(source),
        html: localized ? typeset(locale, html) : html,
        ...(!localized && translated ? { lang: "en" as const } : {}),
      };
    }),
  );
}

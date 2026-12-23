import Image, { getImageProps } from "next/image";

import { ArrowRight, Check } from "lucide-react";
import { getTranslations } from "next-intl/server";

import DownloadButton from "@/components/DownloadButton";
import ScreenshotGallery from "@/components/ScreenshotGallery";
import PopoverDemo from "@/components/demo/PopoverDemo";
import { localeInfo, localizedPath, type LocaleID } from "@/i18n/locales";
import { readReleases } from "@/lib/changelog";
import { demoData, demoStrings } from "@/lib/demo";
import { typeset } from "@/lib/typeset";
import { fetchLatestRelease, REPO } from "@/lib/release";
import { SITE } from "@/lib/site";

// Static imports so the intrinsic size comes from the file rather than from a
// number typed by hand. The hand-typed ones were wrong — every figure claimed a
// height of 520 against four different aspect ratios, so the browser reserved the
// wrong box and the page jumped when each image landed.
import menuDark from "@/public/demo/menu-dark.png";
import menuLight from "@/public/demo/menu-light.png";
import changelogShot from "@/public/screenshots/changelog.png";
import cliShot from "@/public/screenshots/cli.png";
import releaseLogShot from "@/public/screenshots/release-log-timeline.png";
import settingsShot from "@/public/screenshots/settings.png";
import xcodeShot from "@/public/screenshots/xcode.png";

export default async function HomePage({ locale }: { locale: LocaleID }) {
  const [release, translate, notes] = await Promise.all([
    fetchLatestRelease(),
    getTranslations({ locale }),
    readReleases(locale),
  ]);
  const data = demoData();
  const installed = notes.findIndex(entry => entry.version === data.selfVersion);
  // Every string on the page goes through the CJK line-break fixes.
  const t = (key: Parameters<typeof translate>[0]) => typeset(locale, translate(key));
  const menu = { alt: t("menuBar.alt"), sizes: "min(100vw - 3rem, 420px)" };
  const { props: dark } = getImageProps({ ...menu, src: menuDark });
  const isEnglish = locale === "en";
  const pageURL = isEnglish ? SITE.url : `${SITE.url}${localizedPath(locale, "/")}`;

  // Structured data for the one thing this page is about: a downloadable macOS
  // application. Version and download URL are read from the same release fetch
  // the button uses, so the two cannot describe different builds.
  const jsonLD = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE.name,
    description: t("meta.description"),
    url: pageURL,
    ...(isEnglish ? {} : { inLanguage: localeInfo(locale).tag }),
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "macOS 15 or later, Apple Silicon",
    downloadUrl: release.downloadURL,
    releaseNotes: `${SITE.url}/changelog`,
    isAccessibleForFree: true,
    license: `https://github.com/${REPO}/blob/main/LICENSE`,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    ...(release.version ? { softwareVersion: release.version } : {}),
    ...(release.publishedAt ? { datePublished: release.publishedAt } : {}),
  };

  // The site's own name, which Google reads from the home page only — the
  // English one, which is the site's root. The other spelling goes in
  // alternateName rather than competing with it in the title.
  const websiteLD = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    alternateName: SITE.alternateName,
    url: SITE.url,
  };

  return (
    <div className="wrap">
      <script
        type="application/ld+json"
        // The value is built above from our own constants and the GitHub API's
        // release fields, never from user input.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLD) }}
      />
      {isEnglish && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLD) }}
        />
      )}
      <section className="hero">
        <h1>{t("hero.title")}</h1>
        <p>{t("hero.body")}</p>
        <DownloadButton locale={locale} />
      </section>

      <figure className="shot menu-bar-shot">
        <picture>
          <source media="(prefers-color-scheme: dark)" srcSet={dark.srcSet} sizes={dark.sizes} />
          <Image {...menu} src={menuLight} className="shot-narrow" fetchPriority="high" />
        </picture>
        <PopoverDemo
          data={data}
          releases={installed < 0 ? null : {
            current: notes[installed],
            versions: notes.slice(installed).map(({ version, date }) => ({ version, date })),
            changelog: localizedPath(locale, "/changelog"),
          }}
          strings={demoStrings(locale)}
          languageTag={localeInfo(locale).tag}
        />
        <figcaption>
          <div className="demo-caption">
            <span>{t("menuBar.demo")}</span>
            {/* The editor runs in its own document, outside the Next.js layout. */}
            <a className="glass-credit" href={localizedPath(locale, "/duoglass")}>
              <span lang="en">Powered by <strong>DuoGlass</strong></span>
              <span>{t("menuBar.playground")} <ArrowRight size={14} aria-hidden="true" /></span>
            </a>
          </div>
          <span className="shot-caption">{t("menuBar.caption")}</span>
        </figcaption>
      </figure>

      <ul className="points" role="list">
        {[t("features.channels"), t("features.signatures"), t("features.quit")].map((point) => (
          <li key={point}>
            <Check aria-hidden="true" size={18} />
            {point}
          </li>
        ))}
      </ul>

      <ScreenshotGallery
        shots={[
          { src: changelogShot, alt: t("workbench.alt"), caption: t("workbench.caption") },
          { src: cliShot, alt: t("cli.alt"), caption: t("cli.caption") },
          { src: releaseLogShot, alt: t("releaseLog.alt"), caption: t("releaseLog.caption"), narrow: true },
          { src: settingsShot, alt: t("settings.alt"), caption: t("settings.caption") },
          { src: xcodeShot, alt: t("xcode.alt"), caption: t("xcode.caption") },
        ]}
        labels={{
          title: t("gallery.title"),
          previous: t("gallery.previous"),
          next: t("gallery.next"),
          open: t("gallery.open"),
          close: t("gallery.close"),
          original: t("gallery.original"),
          fit: t("gallery.fit"),
        }}
      />
    </div>
  );
}

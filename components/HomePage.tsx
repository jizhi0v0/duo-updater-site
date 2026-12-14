import Image from "next/image";

import { Check } from "lucide-react";
import { getTranslations } from "next-intl/server";

import DownloadButton from "@/components/DownloadButton";
import PopoverDemo from "@/components/demo/PopoverDemo";
import { localeInfo, localizedPath, type LocaleID } from "@/i18n/locales";
import { demoData, demoStrings } from "@/lib/demo";
import { typeset } from "@/lib/typeset";
import { fetchLatestRelease, REPO } from "@/lib/release";
import { SITE } from "@/lib/site";

// Static imports so the intrinsic size comes from the file rather than from a
// number typed by hand. The hand-typed ones were wrong — every figure claimed a
// height of 520 against four different aspect ratios, so the browser reserved the
// wrong box and the page jumped when each image landed.
import changelogShot from "@/public/screenshots/changelog.png";
import cliShot from "@/public/screenshots/cli.png";
import menuBarShot from "@/public/screenshots/menu-bar.png";
import releaseLogShot from "@/public/screenshots/release-log-timeline.png";
import settingsShot from "@/public/screenshots/settings.png";
import xcodeShot from "@/public/screenshots/xcode.png";

export default async function HomePage({ locale }: { locale: LocaleID }) {
  const [release, translate] = await Promise.all([
    fetchLatestRelease(),
    getTranslations({ locale }),
  ]);
  // Every string on the page goes through the CJK line-break fixes.
  const t = (key: Parameters<typeof translate>[0]) => typeset(locale, translate(key));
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
        <Image
          src={menuBarShot}
          alt={t("menuBar.alt")}
          className="shot-narrow"
          sizes="(max-width: 420px) 100vw, 420px"
          fetchPriority="high"
        />
        <PopoverDemo
          data={demoData()}
          strings={demoStrings(locale)}
          languageTag={localeInfo(locale).tag}
        />
        <figcaption>
          <span className="demo-caption">{t("menuBar.demo")}</span>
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

      <figure className="shot">
        <Image
          src={changelogShot}
          alt={t("workbench.alt")}
          className="shot-wide"
          sizes="(max-width: 52rem) 100vw, 760px"
        />
        <figcaption>{t("workbench.caption")}</figcaption>
      </figure>

      <figure className="shot">
        <Image
          src={cliShot}
          alt={t("cli.alt")}
          className="shot-wide"
          sizes="(max-width: 52rem) 100vw, 760px"
        />
        <figcaption>{t("cli.caption")}</figcaption>
      </figure>

      <figure className="shot">
        <Image
          src={releaseLogShot}
          alt={t("releaseLog.alt")}
          className="shot-narrow"
          sizes="(max-width: 52rem) 100vw, 420px"
        />
        <figcaption>{t("releaseLog.caption")}</figcaption>
      </figure>

      <figure className="shot">
        <Image
          src={settingsShot}
          alt={t("settings.alt")}
          className="shot-wide"
          sizes="(max-width: 52rem) 100vw, 760px"
        />
        <figcaption>{t("settings.caption")}</figcaption>
      </figure>

      <figure className="shot">
        <Image
          src={xcodeShot}
          alt={t("xcode.alt")}
          className="shot-wide"
          sizes="(max-width: 52rem) 100vw, 760px"
        />
        <figcaption>{t("xcode.caption")}</figcaption>
      </figure>
    </div>
  );
}

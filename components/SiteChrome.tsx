import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { getTranslations } from "next-intl/server";

import LanguageMenu from "@/components/LanguageMenu";
import NavMenu from "@/components/NavMenu";
import type { LocaleID } from "@/i18n/locales";
import { Link } from "@/i18n/navigation";
import { RELEASES_URL, REPO } from "@/lib/release";
import { SITE } from "@/lib/site";
import { typeset } from "@/lib/typeset";

// Header and footer. Links to this site's own pages are next-intl <Link>s —
// prefetched, client-side, and kept in the current language. Links that leave
// the site (GitHub) stay plain <a>: next/link is for routes of this app.
export default async function SiteChrome({
  locale,
  children,
}: {
  locale: LocaleID;
  children: React.ReactNode;
}) {
  const t = await getTranslations({ locale });

  return (
    <>
      <div className="shell">
        <header className="site-header">
          <div className="wrap">
            <Link className="wordmark" href="/">
              {/* Plain <img>: the SVG switches light/dark itself. */}
              <img src="/icon.svg" alt="" width={28} height={28} />
              {SITE.name}
            </Link>
            <nav className="site-nav">
              <Link href="/docs">{t("nav.docs")}</Link>
              <Link href="/changelog">{t("nav.changelog")}</Link>
              <a href={`https://github.com/${REPO}`}>{t("nav.github")}</a>
            </nav>
            <NavMenu
              label={t("nav.menu")}
              items={[
                { href: "/docs", label: t("nav.docs") },
                { href: "/changelog", label: t("nav.changelog") },
                { href: `https://github.com/${REPO}`, label: t("nav.github"), external: true },
              ]}
            />
            <LanguageMenu />
          </div>
        </header>

        <main>{children}</main>

        <footer className="site-footer">
          <div className="wrap">
            <span className="spacer">
              {/* The footer’s privacy claim covers the Mac app and its update service. */}
              {typeset(locale, t("footer.appClaim"))}
            </span>
            <a href={`https://github.com/${REPO}`}>{t("footer.source")}</a>
            <a href={RELEASES_URL}>{t("footer.releases")}</a>
            <a href={`https://github.com/${REPO}/blob/main/LICENSE`}>{t("footer.licence")}</a>
            <a href={SITE.repo}>{t("footer.thisSite")}</a>
          </div>
        </footer>
      </div>
      {/* /docs/privacy covers both website scripts, Analytics and Speed Insights. */}
      <Analytics />
      <SpeedInsights />
    </>
  );
}

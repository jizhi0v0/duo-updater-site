import { LOCALES, localizedPath } from "@/i18n/locales";

const homePaths = LOCALES.map(({ id }) => localizedPath(id, "/")).join(" ");

// Run after the page markup, before hydration. A second reload can happen
// while the client bundle is still loading.
const homeScroll = `
(() => {
  const homes = document.currentScript.dataset.homes.split(" ");
  const isHome = () => homes.includes(location.pathname) &&
    (!location.hash || location.hash === "#screenshots");

  // Next.js can change routes without replacing the document.
  function savePosition() {
    if (!isHome()) return;
    history.replaceState({ ...history.state, homeScrollY: Math.max(0, window.scrollY) }, "");
  }
  window.addEventListener("pagehide", savePosition);

  // WebKit skips pagehide if a reload interrupts the initial load.
  window.addEventListener("beforeunload", savePosition);
  window.addEventListener("load", () => window.removeEventListener("beforeunload", savePosition));

  if (!isHome() || performance.getEntriesByType("navigation")[0]?.type !== "reload") return;

  // Consume the saved offset once. WebKit otherwise follows the original
  // gallery link again on reload, even after scrolling back to the top.
  const { homeScrollY: y, ...state } = history.state ?? {};
  if (location.hash || Number.isFinite(y)) {
    history.replaceState(state, "", location.pathname + location.search);
  }
  if (!Number.isFinite(y)) return;
  window.scrollTo(0, y);

  // After client-side navigation WebKit can reset the offset just after
  // pageshow. Suppress that one restore, keeping Back and Forward native.
  window.addEventListener("pageshow", () => {
    if (!isHome() || history.scrollRestoration !== "auto") return;
    history.scrollRestoration = "manual";
    function resume() {
      history.scrollRestoration = "auto";
      window.removeEventListener("beforeunload", resume);
    }
    // A background tab may leave before its next animation frame.
    window.addEventListener("beforeunload", resume);
    requestAnimationFrame(resume);
  }, { once: true });
})();
`;

export default function HomeScrollPosition() {
  return <script data-homes={homePaths} dangerouslySetInnerHTML={{ __html: homeScroll }} />;
}

import { LOCALES, localizedPath } from "@/i18n/locales";

const homePaths = LOCALES.map(({ id }) => localizedPath(id, "/")).join(" ");

// Run after the page markup, before hydration. A second reload can happen
// while the client bundle is still loading.
const homeScroll = `
(() => {
  const homes = document.currentScript.dataset.homes.split(" ");
  const isHome = () => homes.includes(location.pathname) &&
    (!location.hash || location.hash === "#screenshots");

  const position = () => Math.max(0, window.scrollY);

  // Next.js can change routes without replacing the document.
  function savePosition() {
    if (!isHome()) return;
    const y = position();
    if (y !== history.state?.homeScrollY) {
      history.replaceState({ ...history.state, homeScrollY: y }, "");
    }
  }
  window.addEventListener("pagehide", savePosition);

  // During an unfinished scroll, iOS can reload before scrollend or either
  // unload event. Updating the Navigation API entry keeps the reload in flight.
  const nav = window.navigation;
  function saveReload(event) {
    if (event.navigationType !== "reload" || !isHome()) return;
    nav.updateCurrentEntry({
      state: { ...nav.currentEntry.getState(), homeReloadY: position() },
    });
  }
  nav?.addEventListener("navigate", saveReload);

  // An interrupted load can skip pagehide, and Mobile Safari can skip
  // beforeunload as well. Keep the last settled position until load.
  window.addEventListener("beforeunload", savePosition);
  window.addEventListener("scrollend", savePosition);
  window.addEventListener("load", () => {
    nav?.removeEventListener("navigate", saveReload);
    window.removeEventListener("beforeunload", savePosition);
    window.removeEventListener("scrollend", savePosition);
    if (isHome() && Number.isFinite(history.state?.homeScrollY)) {
      const { homeScrollY, ...state } = history.state;
      history.replaceState(state, "");
    }
  });

  if (!isHome() || performance.getEntriesByType("navigation")[0]?.type !== "reload") return;

  const { homeReloadY, ...state } = nav?.currentEntry?.getState() ?? {};
  if (Number.isFinite(homeReloadY)) nav.updateCurrentEntry({ state });
  const y = homeReloadY ?? history.state?.homeScrollY;

  // WebKit otherwise follows the original gallery link again on reload,
  // even after scrolling back to the top.
  if (location.hash) {
    history.replaceState(history.state, "", location.pathname + location.search);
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
      window.removeEventListener("pagehide", resume);
    }
    // A background tab may leave before its next animation frame.
    window.addEventListener("beforeunload", resume);
    window.addEventListener("pagehide", resume);
    requestAnimationFrame(resume);
  }, { once: true });
})();
`;

export default function HomeScrollPosition() {
  return <script data-homes={homePaths} dangerouslySetInnerHTML={{ __html: homeScroll }} />;
}

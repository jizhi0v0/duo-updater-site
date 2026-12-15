import { LOCALES, localizedPath } from "@/i18n/locales";

const homePaths = LOCALES.map(({ id }) => localizedPath(id, "/")).join(" ");

// Start before any streamed content can paint. Ordinary visits and history
// traversal stay entirely native. The end marker runs without client JS.
const homeScroll = `
(() => {
  const homes = document.currentScript.dataset.homes.split(" ");
  const isHome = () => homes.includes(location.pathname) &&
    (!location.hash || location.hash === "#screenshots");

  // A second reload can interrupt the response before it is tall enough
  // to show the saved position. Keep that destination until it is visible.
  let pendingY;
  const position = () => pendingY ?? Math.max(0, window.scrollY);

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
  // beforeunload as well. Persist the settled offset before a new document
  // starts reading the history entry, even after load.
  window.addEventListener("beforeunload", savePosition);
  window.addEventListener("scrollend", savePosition);
  window.addEventListener("load", () => {
    nav?.removeEventListener("navigate", saveReload);
    window.removeEventListener("beforeunload", savePosition);
    if (isHome() && Number.isFinite(history.state?.homeScrollY)) {
      const { homeScrollY, ...state } = history.state;
      history.replaceState(state, "");
    }
  });

  if (!isHome()) return;
  const type = performance.getEntriesByType("navigation")[0]?.type;
  const fragment = type === "navigate" && location.hash === "#screenshots";
  if (type === "reload") {
    const { homeReloadY, ...state } = nav?.currentEntry?.getState() ?? {};
    if (Number.isFinite(homeReloadY)) nav.updateCurrentEntry({ state });
    pendingY = homeReloadY ?? history.state?.homeScrollY;
    if (location.hash) {
      history.replaceState(history.state, "", location.pathname + location.search);
    }
  }
  if (!fragment && !Number.isFinite(pendingY)) return;

  // A partial response can otherwise show the top before the gallery or
  // enough document height exists. Never wait for images or hydration.
  const body = document.body;
  function clearPosition() {
    document.removeEventListener("home-markup-ready", positionPage);
    document.removeEventListener("DOMContentLoaded", positionPage);
    pendingY = undefined;
    body.removeAttribute("data-positioning");
  }
  function positionPage() {
    if (fragment) document.getElementById("screenshots")?.scrollIntoView({ block: "start", behavior: "instant" });
    else window.scrollTo(0, pendingY);
    clearPosition();
  }
  if (fragment || pendingY > 0) {
    body.setAttribute("data-positioning", "");
    document.addEventListener("home-markup-ready", positionPage);
    document.addEventListener("DOMContentLoaded", positionPage);
  } else {
    // The top is already visible. A late footer must not undo user input.
    pendingY = undefined;
  }

  // Native restoration can run before pageshow, especially on mobile.
  if (history.scrollRestoration !== "auto") return;
  history.scrollRestoration = "manual";
  let released = false;
  function resume(event) {
    // Next.js mirrors router state with replaceState during hydration.
    if (released) return;
    if (event?.navigationType === "replace" && event.destination.url === location.href) return;
    if (event?.destination?.sameDocument) clearPosition();
    released = true;
    history.scrollRestoration = "auto";
    nav?.removeEventListener("navigate", resume);
    window.removeEventListener("beforeunload", resume);
    window.removeEventListener("pagehide", resume);
  }
  // Release the current entry before client navigation or a background exit.
  nav?.addEventListener("navigate", resume);
  window.addEventListener("beforeunload", resume);
  window.addEventListener("pagehide", resume);
  window.addEventListener("pageshow", () => requestAnimationFrame(resume), { once: true });
})();
`;

export default function HomeScrollPosition() {
  return <script data-homes={homePaths} dangerouslySetInnerHTML={{ __html: homeScroll }} />;
}

export function HomeMarkupReady() {
  return <script dangerouslySetInnerHTML={{ __html: 'document.dispatchEvent(new Event("home-markup-ready"))' }} />;
}

import { useEffect, useState } from "react";
import type { Download, PreferenceChange } from "./preferences";

// The session owns an in-flight job. Navigating to another page should
// neither restart it nor let a cancelled job finish on a later visit.
export function useXcodeDownload(change: (patch: PreferenceChange) => void) {
  const [active, set] = useState<(Download & { start: number })>();
  const [progress, step] = useState(0);
  useEffect(() => {
    if (!active) return;
    const duration = active.action === "install" ? 5200 : 3800;
    const tick = () => {
      const fraction = Math.min(1, (Date.now() - active.start) / duration);
      step(fraction);
      if (fraction === 1) {
        clearInterval(timer);
        const { version, action } = active;
        change(current => ({
          downloads: [...current.downloads, { version, action }],
          ignored: action === "download" ? current.ignored : [...current.ignored, {
            id: "xcode-" + version, label: "Xcode-" + version + ".app", installed: true,
          }],
        }));
        set(undefined);
      }
    };
    const timer = window.setInterval(tick, 100);
    tick();
    return () => clearInterval(timer);
  }, [active, change]);
  return { active, progress, cancel: () => set(undefined), start: (job: Download) => {
    step(0);
    set({ ...job, start: Date.now() });
  } };
}

import { useEffect, useState } from "react";
import type { RemoteHost } from "./settings/preferences";

type Pass = { ids: string[]; manual: boolean; end: number };

// The demo keeps the check with the application, even if the Remote
// tab has never been opened. A connection ID changes only on reconnect.
export function useRemoteChecks(hosts: RemoteHost[], scheduled: boolean) {
  const [pass, setPass] = useState<Pass>();
  const [checked, finish] = useState(new Map<string, number>());

  function start(manual: boolean) {
    const ids = hosts.filter(host => host.cli === "ready" && (manual || host.background))
      .map(host => host.connectionID);
    if (!ids.length) return;
    const end = Date.now() + 900;
    setPass(previous => previous && (previous.manual || !manual) ? previous : { ids, manual, end });
  }

  useEffect(() => {
    if (!pass) return;
    const ids = pass.ids.filter(id => hosts.some(host => host.connectionID === id &&
      host.cli === "ready" && (pass.manual || (scheduled && host.background))));
    if (ids.length !== pass.ids.length) {
      setPass(ids.length ? { ...pass, ids } : undefined);
      return;
    }
    const timer = window.setTimeout(() => {
      finish(previous => {
        const next = new Map<string, number>();
        for (const { connectionID } of hosts) {
          const time = ids.includes(connectionID) ? pass.end : previous.get(connectionID);
          if (time !== undefined) next.set(connectionID, time);
        }
        return next;
      });
      setPass(undefined);
    }, Math.max(0, pass.end - Date.now()));
    return () => clearTimeout(timer);
  }, [hosts, scheduled, pass]);

  return {
    checked, checking: pass?.manual === true, refresh: () => start(true),
    backgroundCheck: () => start(false), cancel: () => setPass(undefined),
  };
}

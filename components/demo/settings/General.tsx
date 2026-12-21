import { Checkbox, FormGroup, FormRow, Picker, Stepper } from "@duoupdater/glass/forms";
import "@duoupdater/glass/forms.css";
import { Info, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Translate } from "@/lib/demo";
import { detection, policy, schedule, store, type Preferences, type Toggle } from "./preferences";

export function General({ prefs, change, reveal, brewInstalled, t, labels }: {
  labels: { increase: string; decrease: string };
  prefs: Preferences;
  change: (patch: Partial<Preferences>) => void;
  reveal?: { id: string };
  brewInstalled: boolean;
  t: Translate;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [info, setInfo] = useState<string>();
  useEffect(() => {
    if (!reveal) return;
    const row = root.current?.querySelector<HTMLElement>(`[data-setting="${reveal.id}"]`);
    if (!row) return;
    const body = row.closest<HTMLElement>(".dg-body")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const show = window.setTimeout(() => {
      const offset = row.getBoundingClientRect().top - body.getBoundingClientRect().top;
      const toolbar = body.previousElementSibling!.clientHeight;
      body.scrollBy({ top: offset + (row.offsetHeight - body.clientHeight - toolbar) / 2, behavior: reduced ? "instant" : "smooth" });
      row.dataset.revealed = "";
    }, reduced ? 0 : 300);
    const hide = window.setTimeout(() => delete row.dataset.revealed, 2300);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
      if (row.hasAttribute("data-revealed")) {
        body.scrollTo({ top: body.scrollTop, behavior: "instant" });
      }
      delete row.dataset.revealed;
    };
  }, [reveal]);

  const label = (key: keyof Preferences) => t("field." + key, prefs.concurrency);
  function options<T extends string>(values: readonly T[]) {
    return values.map(value => ({ value, label: t("option." + value) }));
  }
  function more(key: keyof Preferences) {
    return <button type="button" className="setting-info" aria-label={label(key) + " ⓘ"}
      aria-expanded={info === key} onClick={() => setInfo(info === key ? undefined : key)}><Info size={13} /></button>;
  }
  function toggle(key: Toggle, detail = false, explanation = false) {
    return <FormRow data-setting={key}>
      <Checkbox label={label(key)} checked={prefs[key]} description={detail ? t("detail." + key) : undefined}
        accessory={explanation && more(key)} onChange={checked => change({ [key]: checked })} />
      {explanation && info === key && <div className="setting-help">{t("note." + key)}</div>}
    </FormRow>;
  }

  const scheduled = prefs.checkFrequency !== "manual";
  // This sample account is signed out of GitHub.
  const footer = (scheduled || prefs.hideDockIcon) && <>
    {scheduled && <p>{t("note.tools")}</p>}
    {scheduled && brewInstalled && <p>{t("note.brew")}</p>}
    {prefs.hideDockIcon && <p>{t("note.dock")}</p>}
    {prefs.checkFrequency === "five" &&
      <p className="rate-caution"><TriangleAlert size={13} />{t("note.rate")}</p>}
  </>;

  return <div ref={root} className="general-groups">
    <FormGroup footer={footer}>
      {toggle("launchAtLogin")}
      <FormRow data-setting="checkFrequency">
        <Picker label={label("checkFrequency")} value={prefs.checkFrequency} options={options(schedule)}
          onChange={checkFrequency => change({ checkFrequency })} />
      </FormRow>
      {toggle("animateMenuBarIcon")}
      {toggle("hideDockIcon")}
      {toggle("appRuntimeTags")}
      {toggle("cliRuntimeTags")}
    </FormGroup>
    <FormGroup heading={t("card.AfterAnUpdate")}>
      {toggle("autoRelaunch", true)}
    </FormGroup>
    <FormGroup footer={t("note.concurrency")}>
      <FormRow data-setting="concurrency">
        <Stepper label={label("concurrency")} value={prefs.concurrency} min={1} max={32}
          increaseLabel={labels.increase} decreaseLabel={labels.decrease}
          onChange={concurrency => change({ concurrency })} />
      </FormRow>
    </FormGroup>
    <FormGroup heading={t("card.InstallRouting")}>
      <FormRow data-setting="appStoreUpdates" description={t("detail." + prefs.appStoreUpdates)}>
        <Picker trailing label={label("appStoreUpdates")} value={prefs.appStoreUpdates}
          options={options(store.filter(value => value === "full" || value === prefs.appStoreUpdates))}
          onChange={appStoreUpdates => change({ appStoreUpdates })} />
      </FormRow>
    </FormGroup>
    <FormGroup>
      <FormRow data-setting="selfUpdatingApps" description={<>
        <div>{t("note.vendor")}</div>
        <div>{t("detail." + prefs.selfUpdatingApps)}</div>
      </>}>
        <Picker trailing label={label("selfUpdatingApps")} value={prefs.selfUpdatingApps} options={options(policy)}
          onChange={selfUpdatingApps => change({ selfUpdatingApps })} />
      </FormRow>
    </FormGroup>
    <FormGroup>{toggle("setappBackgroundUpdates", true, true)}</FormGroup>
    <FormGroup>{toggle("brewFallback", true, true)}</FormGroup>
    <FormGroup>{toggle("digestOnlyInstalls", true, true)}</FormGroup>
    <FormGroup>
      <FormRow data-setting="testFlightDetection" description={t("detail." + prefs.testFlightDetection)}>
        <Picker trailing label={label("testFlightDetection")} value={prefs.testFlightDetection} options={options(detection)}
          accessory={more("testFlightDetection")} onChange={testFlightDetection => change({ testFlightDetection })} />
        {info === "testFlightDetection" && <div className="setting-help">{t("note.testFlight")}</div>}
      </FormRow>
    </FormGroup>
  </div>;
}

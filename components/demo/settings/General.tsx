import { Checkbox, FormGroup, FormRow, InfoButton, Picker, Stepper } from "@duoupdater/glass/forms";
import "@duoupdater/glass/forms.css";
import { TriangleAlert } from "lucide-react";
import type { Translate } from "@/lib/demo";
import { detection, policy, schedule, store, type Preferences, type Toggle } from "./preferences";

export function General({ prefs, change, brewInstalled, t, labels }: {
  labels: { increase: string; decrease: string };
  prefs: Preferences;
  change: (patch: Partial<Preferences>) => void;
  brewInstalled: boolean;
  t: Translate;
}) {
  const label = (key: keyof Preferences) => t("field." + key, prefs.concurrency);
  function options<T extends string>(values: readonly T[]) {
    return values.map(value => ({ value, label: t("option." + value) }));
  }
  function more(key: keyof Preferences) {
    return <InfoButton label={t("More information") + " — " + label(key)}
      text={t(key === "testFlightDetection" ? "note.testFlight" : "note." + key)} />;
  }
  function toggle(key: Toggle, detail = false, explanation = false) {
    return <FormRow data-setting={key}>
      <Checkbox label={label(key)} checked={prefs[key]} description={detail ? t("detail." + key) : undefined}
        accessory={explanation && more(key)} onChange={checked => change({ [key]: checked })} />
    </FormRow>;
  }

  const scheduled = prefs.checkFrequency !== "manual";
  const footer = (scheduled || prefs.hideDockIcon) && <>
    {scheduled && <p>{t("note.tools")}</p>}
    {scheduled && brewInstalled && <p>{t("note.brew")}</p>}
    {prefs.hideDockIcon && <p>{t("note.dock")}</p>}
    {prefs.checkFrequency === "five" && !prefs.githubToken &&
      <p className="rate-caution"><TriangleAlert size={13} />{t("note.rate")}</p>}
  </>;

  return <div className="general-groups">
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
      </FormRow>
    </FormGroup>
  </div>;
}

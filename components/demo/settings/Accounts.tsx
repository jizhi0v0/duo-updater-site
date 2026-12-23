import { useLayoutEffect, useRef, useState } from "react";
import { Check, Eye, EyeOff, KeyRound, Terminal } from "lucide-react";
import { Checkbox, FormGroup, FormRow, InfoButton, TextField } from "@duoupdater/glass/forms";
import { ExampleAction } from "./ExampleAction";
import type { PageProps } from "./Updater";

function SampleKey({ prefs, change, t, kind }: PageProps & { kind: "githubToken" | "alcoveLicense" }) {
  const github = kind === "githubToken";
  const [edit, editing] = useState(false);
  const [sample, setSample] = useState(false);
  const [reveal, show] = useState(false);
  const [manual, instance] = useState(false);
  const saved = prefs[kind];
  const visible = edit || !saved;
  const sampleButton = useRef<HTMLButtonElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);
  const previous = useRef(visible);
  useLayoutEffect(() => {
    if (previous.current !== visible) {
      (visible ? sampleButton : changeButton).current?.focus({ preventScroll: true });
      previous.current = visible;
    }
  }, [visible]);
  function reset() {
    editing(false);
    setSample(false);
    instance(false);
    show(false);
  }
  function save() {
    change({ [kind]: true });
    reset();
  }
  const placeholder = t(github ? "Paste token" : "Paste license key");
  return <>
    <FormGroup heading={github ? undefined : t("field.alcoveLicense")}
      accessory={!github && <InfoButton label={t("More information")} text={t("alcove.help")} />} footer={t(github ? "github.footer" : "alcove.footer")}>
      <FormRow data-setting={kind}>
        {github && <div>{t("github.or")}
          <ExampleAction t={t} label={t("create a personal access token")} link>
            {t("github.footer")}
          </ExampleAction>
        </div>}
        <p className="pd-caption">{t("demo.notice")}</p>
        {visible ? <div className="pd-key">
          <TextField readOnly autoComplete="off" label={placeholder} placeholder={placeholder}
            value={!sample ? "" : reveal ? (github ? "DEMO-GITHUB" : "DEMO-ALCOVE") : "••••••••••"} />
          <button type="button" className="pd-link" disabled={!sample}
            aria-label={t(github ? reveal ? "Hide token" : "Show token" : reveal ? "Hide" : "Reveal")}
            onClick={() => show(!reveal)}>{reveal ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          <button className="dg-button" type="button" ref={sampleButton} onClick={() => setSample(true)}>{t("demo.sample")}</button>
        </div> : <div className="pd-pair pd-saved">
          <span className="pd-success"><Check size={16} />{t(github ? "Saved" : "Saved — precise detection enabled.")}</span>
          <span className="pd-actions">
            <button className="dg-button" type="button" ref={changeButton} onClick={() => editing(true)}>{t("Change")}</button>
            <button className="dg-button" type="button" data-danger="" onClick={() => change({ [kind]: false })}>{t("Remove")}</button>
          </span>
        </div>}
      </FormRow>
      {visible && <FormRow className="pd-pair">
        {!github && <small>{t("alcove.hint")}
          <ExampleAction link t={t} label={t("Recover it by email")}>{t("alcove.footer")}</ExampleAction>
        </small>}
        <div className="pd-actions">
          {saved && <button className="dg-button" type="button" onClick={reset}>{t("Cancel")}</button>}
          <button className="dg-button" type="button" data-primary="" onClick={save} disabled={!sample}>
            {t(github ? "Verify & Save" : "Save")}
          </button>
        </div>
      </FormRow>}
    </FormGroup>
    {!github && visible && <FormGroup>
      <FormRow>
        <details>
          <summary>{t("Advanced — set instance ID manually")}</summary>
          <p className="pd-caption">{t("alcove.manual")}</p>
          <div className="pd-key">
            <TextField readOnly label={t("instance_id (UUID)")} placeholder={t("instance_id (UUID)")} value={manual ? "DEMO-INSTANCE" : ""} />
            <button type="button" className="dg-button" onClick={() => instance(true)}>{t("demo.sample")}</button>
            <button type="button" className="dg-button" onClick={save} disabled={!manual || !sample}>{t("Save key + instance ID")}</button>
          </div>
        </details>
      </FormRow>
    </FormGroup>}
  </>;
}

export function GitHub(props: PageProps) {
  const { prefs, change, t } = props;
  const token = prefs.githubToken;
  return <>
    <FormGroup>
      <FormRow>
        <strong className="pd-icon-label"><Terminal size={16} />{t("card.GithubCliIntegration")}</strong>
        <p className="pd-caption">{t("github.unavailable")}</p>
      </FormRow>
      <FormRow data-setting="githubCLI">
        <Checkbox label={t("field.githubCLI")} checked={prefs.githubCLI} onChange={githubCLI => change({ githubCLI })} />
      </FormRow>
    </FormGroup>
    <SampleKey {...props} kind="githubToken" />
    <FormGroup heading={t("GitHub API requests")} footer={t(token ? "github.readings" : "github.shared")}>
      <FormRow>
        <strong className="pd-icon-label"><KeyRound size={14} />{t("Recent readings returned by GitHub (core)")}</strong>
        {[false, ...(token ? [true] : [])].map(personal => {
          const title = t(personal ? "With your token" : "Without a token, on this network");
          const max = personal ? 5000 : 60;
          const left = personal ? 4892 : 38;
          return <div key={title} className="pd-budget">
            <div className="pd-pair"><span>{title}</span><span>{left} / {max}</span></div>
            <meter aria-label={title} max={max} value={left} />
          </div>;
        })}
      </FormRow>
    </FormGroup>
  </>;
}

export function Alcove(props: PageProps) {
  return <SampleKey {...props} kind="alcoveLicense" />;
}

import { ChevronRight } from "lucide-react";

import type { DemoApp } from "@/lib/demo";
import { ActionButton } from "./ActionButton";
import { Spinner } from "./PopoverGlyph";

export function CheckFailures({ apps, languageTag, retrying, disabled, show, retry, t }: {
  apps: DemoApp[];
  languageTag: string;
  retrying: boolean;
  disabled: boolean;
  show: () => void;
  retry: () => void;
  t: (key: string, n?: number) => string;
}) {
  // CheckFailureRules names three apps in full instead of saying “and 1 more”.
  const names = apps.length <= 3
    ? apps.map((app) => app.name)
    : [apps[0].name, apps[1].name, t("%lld more", apps.length - 2)];
  const summary = new Intl.ListFormat(languageTag).format(names);
  return (
    <div className="pd-failures">
      <button type="button" className="pd-show-failed" onClick={show} title={t("Show these apps in the list")}>
        <svg viewBox="0 0 16 16" width={16} height={16} fill="currentColor" aria-hidden="true">
          <path d="M6.65 2.4Q8 .3 9.35 2.4L14.4 12.1Q15.4 14.1 13.1 14.1H2.9Q.6 14.1 1.6 12.1Z M7.4 5V10H8.6V5Z M7.35 11V12.3H8.65V11Z" fillRule="evenodd" />
        </svg>
        <span>
          <strong>{t("%lld apps could not be checked", apps.length)}</strong>
          <span><span>{summary}</span><ChevronRight size={11} aria-hidden="true" /></span>
          <span>{apps[0].checkError}</span>
        </span>
      </button>
      {retrying ? <Spinner label={t("Checking %lld apps…", apps.length)} /> : (
        <ActionButton
          className="pd-button pd-batch-cancel"
          disabled={disabled}
          title={t("Check these apps again — the settled rows are left alone")}
          onClick={retry}
        >
          {t("Retry")} {apps.length}
        </ActionButton>
      )}
    </div>
  );
}

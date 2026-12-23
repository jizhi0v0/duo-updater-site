import { useState, type ReactNode } from "react";
import { Sheet } from "@duoupdater/glass/overlays";
import type { Translate } from "@/lib/demo";

// Preview hand-offs to Finder, system settings and external services in the
// demo itself. The visible button remains the focus target after dismissal.
export function ExampleAction({ t, label, title, children, link = false }: {
  t: Translate;
  label: string;
  title?: string;
  children: ReactNode;
  link?: boolean;
}) {
  const [open, show] = useState(false);
  return <>
    <button type="button" className={link ? "pd-link" : "dg-button"} onClick={event => {
      event.currentTarget.focus({ preventScroll: true });
      show(true);
    }}>{label}</button>
    <ExampleSheet t={t} title={title ?? label} open={open} dismiss={() => show(false)}>{children}</ExampleSheet>
  </>;
}

export function ExampleSheet({ t, title, open, dismiss, children }: {
  t: Translate;
  title: string;
  open: boolean;
  dismiss: () => void;
  children: ReactNode;
}) {
  return <Sheet open={open} onCancel={dismiss} title={title} width={400}>
    <div className="pd-caption">{t("demo.notice")}</div>
    <div>{children}</div>
    <div className="dg-sheet-actions">
      <button type="button" data-primary="" className="dg-button" onClick={dismiss}>{t("demo.close")}</button>
    </div>
  </Sheet>;
}

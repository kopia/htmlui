import React from "react";
import { getLocale, t } from "../i18n";
import { splitError } from "../i18n/errorui";

/**
 * Inline error box: localized summary plus a collapsible, copyable original
 * message. Used where the page body previously rendered <p>{error.message}</p>;
 * modal errors go through showError() in src/i18n/errorui.
 */
export function ErrorBox({ error, title }) {
  const info = splitError(error);
  // English keeps the exact previous error text (`error.message`); the raw
  // server message is still available in the details block.
  const summary = getLocale() === "zh" ? info.summary : (error && error.message) || info.summary;

  return (
    <div className="kopia-inline-error">
      <p className="kopia-inline-error-msg">
        {title && <b>{t(title)} </b>}
        {summary}
      </p>
      {info.raw && info.raw !== summary && (
        <details className="kopia-dialog-raw">
          <summary>{t("Show original message")}</summary>
          {info.tech && <div className="kopia-dialog-tech">{info.tech}</div>}
          <pre>{info.raw}</pre>
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary"
            onClick={() => {
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(info.raw + (info.tech ? "\n" + info.tech : "")).catch(() => {});
              }
            }}
          >
            {t("Copy original message")}
          </button>
        </details>
      )}
    </div>
  );
}

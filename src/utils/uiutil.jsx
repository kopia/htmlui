import { faExclamationTriangle } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import React from "react";
import { sizeDisplayName } from "./formatutils.js";
import { getLocale, t } from "../i18n";
import { showError } from "../i18n/errorui";

export function sizeWithFailures(size, summ, bytesStringBase2) {
  if (size === undefined) {
    return "";
  }

  if (!summ || !summ.errors || !summ.numFailed) {
    return <span>{sizeDisplayName(size, bytesStringBase2)}</span>;
  }

  let caption = t("Encountered {count} errors:", { count: summ.numFailed }) + "\n\n";
  let prefix = "- ";
  if (summ.numFailed === 1) {
    caption = t("Error:") + " ";
    prefix = "";
  }

  caption += summ.errors.map((x) => prefix + x.path + ": " + x.error).join("\n");

  return (
    <span>
      {sizeDisplayName(size, bytesStringBase2)}&nbsp;
      <FontAwesomeIcon color="red" icon={faExclamationTriangle} title={caption} />
    </span>
  );
}

/**
 * In case of an error, redirect to the repository selection
 * @param {error} The error that was returned
 */
export function redirect(e) {
  if (e && e.response && e.response.data && e.response.data.code === "NOT_CONNECTED") {
    window.location.replace("/repo");
  }
}

export function errorAlert(err, prefix) {
  // Chinese gets the localized card (summary + copyable original message);
  // English keeps the exact previous alert() behavior.
  if (getLocale() === "zh") {
    showError(err, { title: prefix ? t(prefix) : undefined });
    return;
  }

  if (!prefix) {
    prefix = "Error";
  }

  prefix += ": ";

  if (err.response && err.response.data && err.response.data.error) {
    alert(prefix + err.response.data.error);
  } else if (err instanceof Error) {
    alert(err);
  } else {
    alert(prefix + JSON.stringify(err));
  }
}

export function toAlgorithmOption(x, defaultID) {
  let text = x.id;

  if (x.id === defaultID) {
    text = t("{id} (RECOMMENDED)", { id: x.id });
  }

  if (x.deprecated) {
    text = t("{id} (NOT RECOMMENDED)", { id: x.id });
  }

  return (
    <option key={x.id} value={x.id}>
      {text}
    </option>
  );
}

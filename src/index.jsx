import React, { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import moment from "moment";
import "moment/locale/zh-cn";
import App from "./App";
import "./css/index.css";
import "./css/UiExtras.css";
import { getLocale, subscribe } from "./i18n";

/**
 * Re-render the whole app when the locale changes. The app is remounted
 * (keyed by locale) so every component picks up the new strings; moment's
 * relative-time locale is switched here as well.
 */
function LocaleRoot() {
  const locale = useSyncExternalStore(subscribe, getLocale, getLocale);
  moment.locale(locale === "zh" ? "zh-cn" : "en");
  return <App key={locale} />;
}

const root = createRoot(document.getElementById("root"));
root.render(<LocaleRoot />);

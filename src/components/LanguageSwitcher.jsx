import React, { use } from "react";
import Col from "react-bootstrap/Col";
import Form from "react-bootstrap/Form";
import PropTypes from "prop-types";
import { UIPreferencesContext } from "../contexts/UIPreferencesContext";
import { LOCALES, t } from "../i18n";

const LANGUAGE_LABELS = { en: "English", zh: "简体中文" };

/**
 * Language picker. The selection is persisted through UIPreferences
 * (the same /api/v1/ui-preferences store used for theme and font size).
 */
export function LanguageSwitcher({ variant = "select" }) {
  const { locale, setLocale } = use(UIPreferencesContext);
  const value = locale === "zh" ? "zh" : "en";

  const handleChange = (event) => {
    if (setLocale) setLocale(event.target.value);
  };

  const options = LOCALES.map((code) => (
    <option key={code} value={code}>
      {LANGUAGE_LABELS[code]}
    </option>
  ));

  if (variant === "navbar") {
    return (
      <Form.Select
        size="sm"
        className="language-switcher"
        aria-label={t("Language")}
        title={t("Select language")}
        value={value}
        onChange={handleChange}
      >
        {options}
      </Form.Select>
    );
  }

  return (
    <Form.Group as={Col} controlId="language">
      <Form.Label className="required">{t("Language")}</Form.Label>
      <Form.Select size="sm" title={t("Select language")} value={value} onChange={handleChange}>
        {options}
      </Form.Select>
    </Form.Group>
  );
}

LanguageSwitcher.propTypes = {
  variant: PropTypes.oneOf(["select", "navbar"]),
};

import React from "react";
import PropTypes from "prop-types";

// Shows a small preview tile per theme, so the effect of a theme is visible without leaving Preferences.
// Each tile carries the theme's CSS class, so the preview uses the same variables as the real UI.
export function ThemePicker({ themes, value, onChange }) {
  return (
    <div className="theme-picker" role="radiogroup" aria-label="Theme preview">
      {themes.map((t) => (
        <div key={t.id} className={value === t.id ? "theme-tile-frame selected" : "theme-tile-frame"}>
          <button
            type="button"
            role="radio"
            aria-checked={value === t.id}
            aria-label={t.label}
            title={t.label}
            data-testid={"theme-tile-" + t.id}
            className={"theme-tile " + t.id}
            onClick={() => onChange(t.id)}
          >
            <span className="theme-tile-name">{t.label}</span>
            <span className="theme-tile-text">
              Snapshots <span className="theme-tile-link">Policies</span>
            </span>
            <span className="theme-tile-chips" aria-hidden="true">
              <span style={{ background: "var(--color-primary)" }} />
              <span style={{ background: "var(--color-secondary)" }} />
              <span style={{ background: "var(--color-success)" }} />
              <span style={{ background: "var(--color-warning)" }} />
              <span style={{ background: "var(--color-danger)" }} />
            </span>
            <span className="theme-tile-row" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}

ThemePicker.propTypes = {
  themes: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
    }),
  ).isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
};

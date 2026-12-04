import React, { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { setLocale as setI18nLocale } from "../i18n";

export const PAGE_SIZES = [10, 20, 30, 40, 50, 100];
export const UIPreferencesContext = React.createContext<UIPreferences>({} as UIPreferences);

const DEFAULT_PREFERENCES = {
  pageSize: PAGE_SIZES[0],
  bytesStringBase2: false,
  defaultSnapshotViewAll: false,
  theme: getDefaultTheme(),
  preferWebDav: false,
  fontSize: "fs-6",
  locale: "en",
} as SerializedUIPreferences;
const PREFERENCES_URL = "/api/v1/ui-preferences";

export type Theme = "light" | "dark" | "pastel" | "ocean";
export type PageSize = 10 | 20 | 30 | 40 | 50 | 100;
export type FontSize = "fs-6" | "fs-5" | "fs-4";
export type Locale = "en" | "zh";

export interface UIPreferences {
  get pageSize(): PageSize;
  get theme(): Theme;
  get bytesStringBase2(): boolean;
  get defaultSnapshotViewAll(): boolean;
  get fontSize(): FontSize;
  get locale(): Locale;
  setLocale: (locale: string) => Promise<void>;
  setTheme: (theme: Theme) => void;
  setPageSize: (pageSize: number) => void;
  setByteStringBase: (bytesStringBase2: string) => void;
  setDefaultSnapshotViewAll: (defaultSnapshotViewAll: boolean) => void;
  setFontSize: (size: string) => void;
}

interface SerializedUIPreferences {
  pageSize?: number;
  bytesStringBase2?: boolean;
  defaultSnapshotViewAll?: boolean;
  theme: Theme;
  fontSize: FontSize;
  locale?: Locale;
}

export interface UIPreferenceProviderProps {
  children: ReactNode;
  initalValue: UIPreferences | undefined;
}

/**
 * Returns a default theme based on the user's browser settings.
 * @returns Theme
 */
function getDefaultTheme(): Theme {
  if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

function normalizePageSize(pageSize: number): PageSize {
  for (let index = 0; index < PAGE_SIZES.length; index++) {
    const element = PAGE_SIZES[index];
    if (pageSize === element) {
      return pageSize as PageSize;
    }
    if (pageSize < element) {
      if (index === 0) {
        return element as PageSize;
      }
      return PAGE_SIZES[index - 1] as PageSize;
    }
  }
  return 100;
}

export function UIPreferenceProvider(props: UIPreferenceProviderProps) {
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const preferencesRef = useRef(preferences);
  preferencesRef.current = preferences;

  const setLocale = useCallback(async (locale: string) => {
    const next: Locale = locale === "zh" ? "zh" : "en";
    const updated = { ...preferencesRef.current, locale: next };
    preferencesRef.current = updated;
    setPreferences(updated);

    // Persist before switching: the app is remounted when the locale changes
    // (see src/index.jsx), and the new mount reads this value back.
    try {
      await axios.put(PREFERENCES_URL, updated);
    } catch (err) {
      console.error(err);
    }
    setI18nLocale(next);
  }, []);

  const setTheme = useCallback(
    (theme: Theme) =>
      setPreferences((oldPreferences) => {
        syncTheme(theme, oldPreferences.fontSize);
        return { ...oldPreferences, theme };
      }),
    [],
  );

  const setPageSize = (pageSize: PageSize) =>
    setPreferences((oldPreferences) => {
      return { ...oldPreferences, pageSize };
    });

  const setByteStringBase = (input: string) =>
    setPreferences((oldPreferences) => {
      const bytesStringBase2 = input === "true";
      return { ...oldPreferences, bytesStringBase2 };
    });

  const setDefaultSnapshotViewAll = (input: boolean) =>
    setPreferences((oldPreferences) => {
      return { ...oldPreferences, defaultSnapshotViewAll: input };
    });

  const setFontSize = useCallback(
    (fontSize: FontSize) =>
      setPreferences((oldPreferences) => {
        syncTheme(oldPreferences.theme, fontSize);
        return { ...oldPreferences, fontSize };
      }),
    [],
  );

  useEffect(() => {
    axios
      .get(PREFERENCES_URL)
      .then((result) => {
        const storedPreferences = result.data as SerializedUIPreferences;
        if (!storedPreferences.theme || (storedPreferences.theme as string) === "") {
          storedPreferences.theme = getDefaultTheme();
        }
        if (!storedPreferences.fontSize || (storedPreferences.fontSize as string) === "") {
          storedPreferences.fontSize = DEFAULT_PREFERENCES.fontSize;
        }
        if (!storedPreferences.pageSize || storedPreferences.pageSize === 0) {
          storedPreferences.pageSize = DEFAULT_PREFERENCES.pageSize;
        } else {
          storedPreferences.pageSize = normalizePageSize(storedPreferences.pageSize);
        }
        setTheme(storedPreferences.theme);
        setFontSize(storedPreferences.fontSize);
        setPreferences(storedPreferences);
        setI18nLocale(storedPreferences.locale === "zh" ? "zh" : "en");
        setPreferencesLoaded(true);
      })
      .catch((err) => {
        console.error(err);
        setPreferencesLoaded(true);
      });
  }, [setTheme, setFontSize]);

  useEffect(() => {
    if (!preferences || !preferencesLoaded) {
      return;
    }
    axios
      .put(PREFERENCES_URL, preferences)
      .then((_result) => {})
      .catch((err) => console.error(err));
  }, [preferences, preferencesLoaded]);

  /**
   * Synchronizes the theme as well as the font size with the class.
   * To prevent any situations, where the theme or the font size is not in sync with the class,
   * we first remove every element and set them again.
   *
   * @param theme
   * The theme to be set
   * @param fontSize
   * The font size to be set
   */
  const syncTheme = (theme: Theme, fontSize: FontSize) => {
    const doc = document.querySelector("html")!;
    doc.classList.remove(...doc.classList);
    doc.classList.add(theme, fontSize);
  };

  const providedValue = {
    ...preferences,
    setLocale,
    setTheme,
    setPageSize,
    setByteStringBase,
    setDefaultSnapshotViewAll,
    setFontSize,
  } as UIPreferences;

  return <UIPreferencesContext value={providedValue}>{props.children}</UIPreferencesContext>;
}

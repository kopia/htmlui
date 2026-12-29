import { afterEach, describe, expect, it } from "vitest";
import { getLocale, setLocale, t, translateErrorMessage } from "../../src/i18n";

afterEach(() => {
  setLocale("en");
});

describe("i18n", () => {
  it("defaults to English and leaves strings untouched", () => {
    expect(getLocale()).toBe("en");
    expect(t("Snapshots")).toBe("Snapshots");
    expect(t("Delete Selected ({count})", { count: 3 })).toBe("Delete Selected (3)");
    expect(translateErrorMessage("Access denied.")).toBe(null);
  });

  it("translates and interpolates in Chinese", () => {
    setLocale("zh");

    expect(getLocale()).toBe("zh");
    expect(t("Snapshots")).toBe("快照");
    expect(t("Delete Selected ({count})", { count: 3 })).toBe("删除所选（3）");
    expect(t("Let's dance!")).toBe("Let's dance!");
    expect(document.documentElement.lang).toBe("zh-CN");
  });

  it("maps server errors in Chinese only", () => {
    setLocale("zh");
    expect(translateErrorMessage("Access denied.")).toBeTruthy();
    setLocale("en");
    expect(translateErrorMessage("Access denied.")).toBe(null);
  });

  it("falls back to English for unknown keys", () => {
    setLocale("zh");
    expect(t("Some untranslated string")).toBe("Some untranslated string");
  });
});

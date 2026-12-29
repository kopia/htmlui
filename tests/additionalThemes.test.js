import { describe, test, expect } from "vitest";
import { additionalThemes } from "../src/additionalThemes";
import { readFileSync } from "fs";
import { resolve } from "path";

const css = readFileSync(resolve(__dirname, "../src/css/AdditionalThemes.css"), "utf-8");

describe("additionalThemes", () => {
  test("has unique ids", () => {
    const ids = additionalThemes.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("does not reuse the names of the built-in themes", () => {
    for (const t of additionalThemes) {
      expect(["light", "dark", "pastel", "ocean"]).not.toContain(t.id);
    }
  });

  test.each(additionalThemes)("$label has a CSS class with all theme variables", (t) => {
    const block = css.match(new RegExp("[.]" + t.id + " [{]([^}]*)[}]"));
    expect(block).not.toBeNull();
    for (const v of [
      "--background-color",
      "--color-primary",
      "--color-secondary",
      "--color-warning",
      "--color-success",
      "--color-submit",
      "--color-select",
      "--color-link",
      "--color-light",
      "--color-text",
      "--color-text-body",
      "--color-text-nav",
      "--color-text-form-help",
      "--color-error",
      "--color-danger",
    ]) {
      expect(block[1]).toContain(v + ":");
    }
  });
});

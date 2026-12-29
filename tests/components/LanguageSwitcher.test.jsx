import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fireEvent, render, waitFor } from "@testing-library/react";
import React from "react";
import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { UIPreferenceProvider } from "../../src/contexts/UIPreferencesContext";
import { LanguageSwitcher } from "../../src/components/LanguageSwitcher";
import { getLocale, setLocale } from "../../src/i18n";

let axiosMock;

beforeEach(() => {
  axiosMock = new MockAdapter(axios);
  axiosMock.onGet("/api/v1/ui-preferences").reply(200, { locale: "en", theme: "light", fontSize: "fs-6" });
  axiosMock.onPut("/api/v1/ui-preferences").reply(200);
});

afterEach(() => {
  axiosMock.restore();
  setLocale("en");
});

describe("LanguageSwitcher", () => {
  it("shows the stored locale and persists changes", async () => {
    const { container } = render(
      <UIPreferenceProvider>
        <LanguageSwitcher />
      </UIPreferenceProvider>,
    );

    const select = container.querySelector("select");
    await waitFor(() => expect(select.value).toBe("en"));

    fireEvent.change(select, { target: { value: "zh" } });

    await waitFor(() => expect(getLocale()).toBe("zh"));
    await waitFor(() => {
      const put = axiosMock.history.put.filter((r) => r.url === "/api/v1/ui-preferences");
      expect(put.length).toBeGreaterThan(0);
      expect(JSON.parse(put[put.length - 1].data).locale).toBe("zh");
    });
  });
});

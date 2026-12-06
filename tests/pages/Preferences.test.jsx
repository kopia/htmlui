import { additionalThemes } from "../../src/additionalThemes";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Preferences } from "../../src/pages/Preferences";
import React from "react";
import { setupAPIMock } from "../testutils/api-mocks";

let axiosMock;

/**
 * Setup API mocks before each test
 */
beforeEach(() => {
  axiosMock = setupAPIMock();
  // Add mock for notification profiles endpoint that NotificationEditor uses
  axiosMock.onGet("/api/v1/notificationProfiles").reply(200, []);

  render(<Preferences />);
});

/**
 * Clean up after each test
 */
afterEach(() => {
  axiosMock.reset();
});

/**
 *
 */
describe("Select the light theme", () => {
  test("Should select light theme", () => {
    userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Select theme" }),
      screen.getByRole("option", { name: "light" }),
    );

    expect(screen.getByRole("option", { name: "light" }).selected).toBe(true);
  });
});

/**
 *
 */
describe("Test number of themes", () => {
  test("Should have the four Kopia themes plus the additional themes", () => {
    let theme = screen.getByRole("combobox", { name: "Select theme" });
    expect(theme).toHaveLength(4 + additionalThemes.length);
  });

  test("Should list dark additional themes before light ones", () => {
    const labels = screen.getAllByRole("option").map((o) => o.textContent);
    const firstDark = additionalThemes.find((t) => t.dark).label;
    const firstLight = additionalThemes.find((t) => !t.dark).label;
    expect(labels.indexOf(firstDark)).toBeLessThan(labels.indexOf(firstLight));
  });
});

/**
 *
 */
describe("Theme preview", () => {
  test("Should show a preview tile for every theme", () => {
    expect(screen.getAllByRole("radio")).toHaveLength(4 + additionalThemes.length);
  });
});

/**
 *
 */
describe("Test byte representation", () => {
  test("Should have two options", () => {
    let theme = screen.getByRole("combobox", {
      name: "Select byte representation",
    });
    expect(theme).toHaveLength(2);
  });
});

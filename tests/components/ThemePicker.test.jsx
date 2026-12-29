import React from "react";
import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom";
import { ThemePicker } from "../../src/components/ThemePicker";

const themes = [
  { id: "light", label: "light" },
  { id: "dark", label: "dark" },
  { id: "theme-mariana", label: "Mariana" },
];

describe("ThemePicker", () => {
  test("renders one tile per theme with the theme's CSS class", () => {
    render(<ThemePicker themes={themes} value="light" onChange={vi.fn()} />);
    expect(screen.getAllByRole("radio")).toHaveLength(3);
    expect(screen.getByTestId("theme-tile-theme-mariana")).toHaveClass("theme-tile", "theme-mariana");
  });

  test("marks the active theme", () => {
    render(<ThemePicker themes={themes} value="dark" onChange={vi.fn()} />);
    expect(screen.getByRole("radio", { name: "dark" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "light" })).toHaveAttribute("aria-checked", "false");
  });

  test("selects a theme on click", async () => {
    const onChange = vi.fn();
    render(<ThemePicker themes={themes} value="light" onChange={onChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "Mariana" }));
    expect(onChange).toHaveBeenCalledWith("theme-mariana");
  });
});

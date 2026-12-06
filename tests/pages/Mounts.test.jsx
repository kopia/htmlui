import React from "react";
import { describe, test, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Mounts, contentsPreview } from "../../src/pages/Mounts";
import { UIPreferencesContext } from "../../src/contexts/UIPreferencesContext";
import { setupAPIMock } from "../testutils/api-mocks";
import "@testing-library/jest-dom";
import { setupIntervalMocks, cleanupIntervalMocks, triggerIntervals } from "../testutils/interval-mocks";

let axiosMock;

vi.mock("react-router", async () => {
  const { createRouterMock } = await import("../testutils/react-router-mock.jsx");
  return createRouterMock({ components: { only: true } })();
});

const mockUIPreferences = {
  pageSize: 10,
  theme: "light",
  bytesStringBase2: false,
  defaultSnapshotViewAll: false,
  fontSize: "fs-6",
  setTheme: vi.fn(),
  setPageSize: vi.fn(),
  setByteStringBase: vi.fn(),
  setDefaultSnapshotViewAll: vi.fn(),
  setFontSize: vi.fn(),
};

const renderMounts = () => {
  return render(
    <UIPreferencesContext.Provider value={mockUIPreferences}>
      <Mounts />
    </UIPreferencesContext.Provider>,
  );
};

const mountedDirEntries = {
  entries: [
    { name: "Invoices", type: "d", obj: "k1" },
    { name: "Contracts", type: "d", obj: "k2" },
    { name: "notes.txt", type: "f", obj: "o3" },
  ],
};

beforeEach(() => {
  axiosMock = setupAPIMock();
  vi.clearAllMocks();
  setupIntervalMocks();
  delete window.kopiaUI;
});

afterEach(() => {
  axiosMock.reset();
  cleanupIntervalMocks();
  delete window.kopiaUI;
});

describe("contentsPreview", () => {
  test("returns empty string when contents are unknown", () => {
    expect(contentsPreview(undefined)).toBe("");
  });

  test("marks empty directories", () => {
    expect(contentsPreview([])).toBe("(empty)");
  });

  test("lists entries and marks directories with a trailing slash", () => {
    expect(contentsPreview(mountedDirEntries.entries)).toBe("Invoices/, Contracts/, notes.txt");
  });

  test("truncates long listings", () => {
    const entries = [];
    for (let i = 0; i < 8; i++) {
      entries.push({ name: "f" + i, type: "f" });
    }
    expect(contentsPreview(entries)).toBe("f0, f1, f2, f3, f4, ... (+3 more)");
  });
});

describe("Mounts component", () => {
  test("shows loading state initially", () => {
    axiosMock.onGet("/api/v1/mounts").reply(() => new Promise(() => {}));

    renderMounts();
    expect(screen.getByText("Loading ...")).toBeInTheDocument();
  });

  test("shows info message when nothing is mounted", async () => {
    axiosMock.onGet("/api/v1/mounts").reply(200, { items: [] });

    renderMounts();

    await waitFor(() => {
      expect(screen.getByText(/No snapshots are currently mounted/)).toBeInTheDocument();
    });
  });

  test("lists mounts with path and contents preview linking to the mounted directory", async () => {
    axiosMock.onGet("/api/v1/mounts").reply(200, { items: [{ path: "W:", root: "kabc123" }] });
    axiosMock.onGet("/api/v1/objects/kabc123").reply(200, mountedDirEntries);

    renderMounts();

    await waitFor(() => {
      expect(screen.getByText("W:")).toBeInTheDocument();
      expect(screen.getByText("Invoices/, Contracts/, notes.txt")).toBeInTheDocument();
    });

    expect(screen.getByText("Invoices/, Contracts/, notes.txt").closest("a")).toHaveAttribute(
      "href",
      "/snapshots/dir/kabc123",
    );
  });

  test("falls back to the object ID when contents cannot be fetched", async () => {
    axiosMock.onGet("/api/v1/mounts").reply(200, { items: [{ path: "/mnt/x", root: "kdef456" }] });
    axiosMock.onGet("/api/v1/objects/kdef456").reply(500);

    renderMounts();

    await waitFor(() => {
      expect(screen.getByText("/mnt/x")).toBeInTheDocument();
    });
    expect(screen.getByText("kdef456")).toBeInTheDocument();
  });

  test("unmounts a snapshot and refreshes the list", async () => {
    let mounted = true;
    axiosMock.onGet("/api/v1/mounts").reply(() => [200, { items: mounted ? [{ path: "W:", root: "kabc123" }] : [] }]);
    axiosMock.onGet("/api/v1/objects/kabc123").reply(200, mountedDirEntries);
    axiosMock.onDelete("/api/v1/mounts/kabc123").reply(() => {
      mounted = false;
      return [200, {}];
    });

    renderMounts();

    await waitFor(() => {
      expect(screen.getByTestId("unmount-kabc123")).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId("unmount-kabc123"));

    await waitFor(() => {
      expect(axiosMock.history.delete[0].url).toBe("/api/v1/mounts/kabc123");
      expect(screen.getByText(/No snapshots are currently mounted/)).toBeInTheDocument();
    });
  });

  test("shows Browse button only in KopiaUI", async () => {
    window.kopiaUI = { browseDirectory: vi.fn() };
    axiosMock.onGet("/api/v1/mounts").reply(200, { items: [{ path: "W:", root: "kabc123" }] });
    axiosMock.onGet("/api/v1/objects/kabc123").reply(200, mountedDirEntries);

    renderMounts();

    await waitFor(() => {
      expect(screen.getByText("Browse")).toBeInTheDocument();
    });

    await userEvent.click(screen.getByText("Browse"));
    expect(window.kopiaUI.browseDirectory).toHaveBeenCalledWith("W:");
  });

  test("does not show Browse button in a web browser", async () => {
    axiosMock.onGet("/api/v1/mounts").reply(200, { items: [{ path: "W:", root: "kabc123" }] });
    axiosMock.onGet("/api/v1/objects/kabc123").reply(200, mountedDirEntries);

    renderMounts();

    await waitFor(() => {
      expect(screen.getByText("W:")).toBeInTheDocument();
    });
    expect(screen.queryByText("Browse")).not.toBeInTheDocument();
  });

  test("picks up new mounts on refresh without refetching known contents", async () => {
    let items = [{ path: "W:", root: "kabc123" }];
    axiosMock.onGet("/api/v1/mounts").reply(() => [200, { items }]);
    axiosMock.onGet("/api/v1/objects/kabc123").reply(200, mountedDirEntries);
    axiosMock.onGet("/api/v1/objects/kxyz789").reply(200, { entries: [{ name: "Photos", type: "d" }] });

    renderMounts();

    await waitFor(() => {
      expect(screen.getByText("Invoices/, Contracts/, notes.txt")).toBeInTheDocument();
    });

    items = [...items, { path: "X:", root: "kxyz789" }];
    await triggerIntervals();

    await waitFor(() => {
      expect(screen.getByText("X:")).toBeInTheDocument();
      expect(screen.getByText("Photos/")).toBeInTheDocument();
    });

    expect(axiosMock.history.get.filter((r) => r.url === "/api/v1/objects/kabc123")).toHaveLength(1);
  });

  test("shows error message when mounts cannot be listed", async () => {
    axiosMock.onGet("/api/v1/mounts").reply(500, { message: "boom" });

    renderMounts();

    await waitFor(() => {
      expect(screen.getByText(/Request failed with status code 500/)).toBeInTheDocument();
    });
  });
});

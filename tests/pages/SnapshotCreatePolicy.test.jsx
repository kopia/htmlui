import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import "@testing-library/jest-dom";
import { SnapshotCreate } from "../../src/pages/SnapshotCreate";
import { setupAPIMock } from "../testutils/api-mocks";

const source = { path: "/new folder", userName: "testuser", host: "testhost" };
const policyURL = "/api/v1/policy?userName=testuser&host=testhost&path=%2Fnew%20folder";
let api;

beforeEach(() => {
  api = setupAPIMock();
  api.onGet("/api/v1/sources").reply(200, {
    localUsername: source.userName,
    localHost: source.host,
    sources: [],
  });
  api.onPost("/api/v1/paths/resolve", { path: "/new folder" }).reply(200, { source });
  api.onGet(policyURL).reply(404, { code: "NOT_FOUND" });
  api.onPost(/^\/api\/v1\/policy\/resolve\?/).reply(200, {});
});

afterEach(() => {
  api.restore();
  vi.restoreAllMocks();
});

async function openNewSource() {
  render(
    <MemoryRouter>
      <SnapshotCreate />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByTestId("control-path"), { target: { value: "/new folder" } });
  const save = await screen.findByRole("button", { name: "Save Policy" });
  await waitFor(() => expect(save).toBeEnabled());
  await act(async () => {
    fireEvent.change(screen.getByTestId("control-policy.retention.keepLatest"), { target: { value: "7" } });
  });
  return save;
}

test("saves policy for a new snapshot source without requesting a snapshot", async () => {
  api.onPut(policyURL).reply(200, {});
  const save = await openNewSource();
  fireEvent.click(save);

  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Policy saved"));
  expect(api.history.put).toHaveLength(1);
  expect(api.history.put[0].url).toBe(policyURL);
  expect(JSON.parse(api.history.put[0].data)).toEqual({ retention: { keepLatest: 7 } });
  expect(api.history.post.some(({ url }) => url === "/api/v1/sources")).toBe(false);
  expect(screen.getByRole("heading", { name: "New Snapshot" })).toBeInTheDocument();

  await act(async () => {
    fireEvent.change(screen.getByTestId("control-policy.retention.keepLatest"), { target: { value: "8" } });
  });
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

test("keeps policy edits when the save fails and allows retry", async () => {
  const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
  api.onPut(policyURL).replyOnce(500, { error: "Repository unavailable" }).onPut(policyURL).reply(200, {});
  const save = await openNewSource();
  fireEvent.click(save);

  await waitFor(() => expect(alert).toHaveBeenCalledWith("Error saving policy: Repository unavailable"));
  await waitFor(() => expect(save).toBeEnabled());
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  fireEvent.click(save);

  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Policy saved"));
  expect(api.history.put).toHaveLength(2);
  expect(JSON.parse(api.history.put[1].data)).toEqual({ retention: { keepLatest: 7 } });
});

test("waits for the new path and its policy before saving", async () => {
  const secondPolicyURL = "/api/v1/policy?userName=testuser&host=testhost&path=%2Fother";
  let resolvePath;
  let resolvePolicy;
  api
    .onPost("/api/v1/paths/resolve", { path: "/other" })
    .reply(() => new Promise((resolve) => (resolvePath = resolve)));
  api.onGet(secondPolicyURL).reply(() => new Promise((resolve) => (resolvePolicy = resolve)));
  api.onPut(secondPolicyURL).reply(200, {});

  const oldSave = await openNewSource();
  fireEvent.change(screen.getByTestId("control-path"), { target: { value: "/other" } });
  expect(oldSave).toBeDisabled();
  fireEvent.submit(oldSave.closest("form"));
  expect(api.history.put).toHaveLength(0);
  await waitFor(() => expect(resolvePath).toBeTypeOf("function"));
  await act(async () => resolvePath([200, { source: { ...source, path: "/other" } }]));

  await waitFor(() => expect(resolvePolicy).toBeTypeOf("function"));
  expect(screen.queryByRole("button", { name: "Save Policy" })).not.toBeInTheDocument();
  await act(async () => resolvePolicy([200, { retention: { keepLatest: 42 } }]));
  fireEvent.click(await screen.findByRole("button", { name: "Save Policy" }));

  await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Policy saved"));
  expect(api.history.put).toHaveLength(1);
  expect(api.history.put[0].url).toBe(secondPolicyURL);
  expect(JSON.parse(api.history.put[0].data)).toEqual({ retention: { keepLatest: 42 } });
});

test("keeps the current draft when an older path response arrives", async () => {
  let resolveOldPath;
  api
    .onPost("/api/v1/paths/resolve", { path: "/old" })
    .reply(() => new Promise((resolve) => (resolveOldPath = resolve)));

  await openNewSource();
  api.onPost("/api/v1/paths/resolve", { path: "/new folder" }).reply(500, {});
  const path = screen.getByTestId("control-path");
  fireEvent.change(path, { target: { value: "/old" } });
  await waitFor(() => expect(resolveOldPath).toBeTypeOf("function"));
  fireEvent.change(path, { target: { value: "/new folder" } });
  await act(async () => resolveOldPath([200, { source: { ...source, path: "/old" } }]));

  expect(screen.getByTestId("control-policy.retention.keepLatest")).toHaveValue("7");
});

test("waits for each policy write before another can start", async () => {
  let finishSave;
  let finishSnapshot;
  api.onPut(policyURL).reply(() => new Promise((resolve) => (finishSave = resolve)));
  api.onPost("/api/v1/sources").reply(() => new Promise((resolve) => (finishSnapshot = resolve)));
  const save = await openNewSource();
  const snapshot = screen.getByRole("button", { name: "Snapshot Now" });

  await act(async () => fireEvent.click(save));
  expect(snapshot).toBeDisabled();
  await act(async () => finishSave([200, {}]));
  expect(snapshot).toBeEnabled();

  await act(async () => fireEvent.click(snapshot));
  expect(save).toBeDisabled();
  await act(async () => finishSnapshot([200, {}]));
  expect(api.history.put).toHaveLength(1);
  expect(api.history.post.filter(({ url }) => url === "/api/v1/sources")).toHaveLength(1);
});

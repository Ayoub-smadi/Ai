import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mergeRemoteEntries } from "./remote-storage";

describe("mergeRemoteEntries", () => {
  it("keeps local pending edits instead of replacing them with stale remote data", () => {
    const merged = mergeRemoteEntries(
      [
        { key: "qadri-admin-settings", value: "stale-remote" },
        { key: "qadri-products", value: "remote-products" },
      ],
      new Map([["qadri-admin-settings", "new-local"]]),
      new Set(),
    );

    assert.deepEqual(merged, [{ key: "qadri-products", value: "remote-products" }]);
  });

  it("does not resurrect keys that are pending deletion", () => {
    const merged = mergeRemoteEntries(
      [{ key: "qadri-admin-settings", value: "stale-remote" }],
      new Map(),
      new Set(["qadri-admin-settings"]),
    );

    assert.deepEqual(merged, []);
  });
});

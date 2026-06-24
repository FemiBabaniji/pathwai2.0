// @vitest-environment jsdom

import { beforeEach, describe, expect, it } from "vitest";
import {
  readDirectoryInferenceCache,
  writeDirectoryInferenceCache,
} from "@/components/accelerator/network/directory-inference-cache";

const samplePayload = {
  matches: [],
  mode: "ai" as const,
  scopeCounts: {
    all: 1,
    pilot: 0,
    recent: 1,
    smart: 1,
  },
  summary: "cached view",
  totalMatches: 1,
  totalPages: 1,
};

describe("directory inference cache", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("persists and restores cached inference payloads", () => {
    const requestKey = JSON.stringify({
      tenantSlug: "bfn-uoft",
      query: "climate founders",
    });

    writeDirectoryInferenceCache(requestKey, samplePayload);

    expect(readDirectoryInferenceCache(requestKey)).toEqual(samplePayload);

    const persistedKeys = Object.keys(window.sessionStorage).filter((key) => (
      key.startsWith("accelerator-directory-results:")
    ));
    expect(persistedKeys.length).toBeGreaterThan(0);
  });
});

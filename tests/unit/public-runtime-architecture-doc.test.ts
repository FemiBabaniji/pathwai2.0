import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PUBLIC_RUNTIME_ARCHITECTURE_DOC_PATH,
  PUBLIC_RUNTIME_ARCHITECTURE_TRACKED_FILES,
} from "@/lib/public-runtime/architecture-doc";
import {
  renderPublicRuntimeArchitectureFingerprint,
  renderPublicRuntimeArchitectureMarkdown,
} from "@/lib/public-runtime/architecture-markdown";

describe("public runtime architecture doc", () => {
  it("stays synced to the tracked public runtime boundary files", () => {
    const trackedFileContents = Object.fromEntries(
      PUBLIC_RUNTIME_ARCHITECTURE_TRACKED_FILES.map((file) => [
        file,
        fs.readFileSync(path.join(process.cwd(), file), "utf8"),
      ]),
    );
    const fingerprint = renderPublicRuntimeArchitectureFingerprint(trackedFileContents);
    const expected = renderPublicRuntimeArchitectureMarkdown(fingerprint);
    const actual = fs.readFileSync(path.join(process.cwd(), PUBLIC_RUNTIME_ARCHITECTURE_DOC_PATH), "utf8");

    expect(actual).toBe(expected);
  });
});


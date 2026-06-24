import { describe, expect, it } from "vitest";
import {
  buildPrewarmUrl,
  hasFlag,
  readArgValue,
  resolvePrewarmHost,
} from "../../scripts/dev-with-prewarm.shared";

describe("dev prewarm helper", () => {
  it("reads long and short next-dev flag values", () => {
    expect(readArgValue(["--port", "4011"], ["--port", "-p"])).toBe("4011");
    expect(readArgValue(["-p=4012"], ["--port", "-p"])).toBe("4012");
    expect(readArgValue(["--hostname=lvh.me"], ["--hostname", "-H"])).toBe("lvh.me");
  });

  it("detects informational flags that should skip prewarm", () => {
    expect(hasFlag(["--help"], ["--help", "-h"])).toBe(true);
    expect(hasFlag(["-h"], ["--help", "-h"])).toBe(true);
    expect(hasFlag(["--port", "3000"], ["--help", "-h"])).toBe(false);
  });

  it("normalizes wildcard hosts for a local prewarm request", () => {
    expect(resolvePrewarmHost(null)).toBe("127.0.0.1");
    expect(resolvePrewarmHost("0.0.0.0")).toBe("127.0.0.1");
    expect(resolvePrewarmHost("::")).toBe("::1");
    expect(resolvePrewarmHost("lvh.me")).toBe("lvh.me");
  });

  it("builds a valid absolute prewarm URL", () => {
    expect(buildPrewarmUrl({
      host: "127.0.0.1",
      pathName: "bfn-uoft/directory",
      port: "4011",
    }).toString()).toBe("http://127.0.0.1:4011/bfn-uoft/directory");

    expect(buildPrewarmUrl({
      host: "::1",
      pathName: "/bfn-uoft/directory",
      port: "4011",
    }).toString()).toBe("http://[::1]:4011/bfn-uoft/directory");
  });
});

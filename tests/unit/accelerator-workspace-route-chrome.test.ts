import { describe, expect, it } from "vitest";
import { readAcceleratorWorkspaceRouteChrome } from "@/components/dashboard/accelerator/sidebar/accelerator-workspace-route-chrome";

describe("readAcceleratorWorkspaceRouteChrome", () => {
  it("uses the workspace shell for the directory route", () => {
    expect(readAcceleratorWorkspaceRouteChrome("directory", [])).toEqual({
      lockViewport: true,
      mobileTitle: "Directory",
      wrapWithShell: true,
    });
  });

  it("locks the requests workspace viewport", () => {
    expect(readAcceleratorWorkspaceRouteChrome("dashboard", ["requests"])).toEqual({
      lockViewport: true,
      mobileTitle: "Requests",
      wrapWithShell: true,
    });
  });

  it("skips the accelerator shell for smart intakes", () => {
    expect(readAcceleratorWorkspaceRouteChrome("dashboard", ["smart-intakes"])).toEqual({
      lockViewport: false,
      mobileTitle: "Smart Intakes",
      wrapWithShell: false,
    });
  });

  it("skips tenant workspace chrome for Super Admin solutions", () => {
    expect(readAcceleratorWorkspaceRouteChrome("dashboard", ["solutions"])).toEqual({
      lockViewport: false,
      mobileTitle: "Solutions",
      wrapWithShell: false,
    });
  });

  it("falls back to the default dashboard chrome for the dashboard root", () => {
    expect(readAcceleratorWorkspaceRouteChrome("dashboard", [])).toEqual({
      lockViewport: false,
      mobileTitle: "Workspace",
      wrapWithShell: true,
    });
  });

  it("skips shell chrome for disabled known routes", () => {
    expect(readAcceleratorWorkspaceRouteChrome("dashboard", ["campaigns"], ["directory", "results"])).toEqual({
      lockViewport: false,
      mobileTitle: "Workspace",
      wrapWithShell: false,
    });
  });
});

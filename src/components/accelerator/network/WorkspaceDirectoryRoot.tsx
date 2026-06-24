"use client";

import { AcceleratorNetworkDirectory, type AcceleratorNetworkDirectoryProps } from "./BfnNetworkDirectory";

export function WorkspaceDirectoryRoot(props: AcceleratorNetworkDirectoryProps) {
  return <AcceleratorNetworkDirectory {...props} directoryAccessMode="workspace" />;
}

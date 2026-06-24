"use client";

import { AcceleratorNetworkDirectory, type AcceleratorNetworkDirectoryProps } from "./BfnNetworkDirectory";

export function PublicDirectoryRoot(props: AcceleratorNetworkDirectoryProps) {
  return <AcceleratorNetworkDirectory {...props} directoryAccessMode="public" />;
}

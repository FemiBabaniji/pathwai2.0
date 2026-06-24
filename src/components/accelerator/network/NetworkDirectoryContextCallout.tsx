"use client";

import { Users } from "lucide-react";
import {
  PathwaiButton,
  PathwaiDarkCallout,
} from "@/components/pathwai";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";
import type { NetworkDirectoryBranding } from "./directory-branding";

export function NetworkDirectoryContextCallout(args: {
  baseHref: string;
  branding: NetworkDirectoryBranding;
  profile: AcceleratorNetworkDirectoryProfile;
}) {
  return (
    <PathwaiDarkCallout
      eyebrow={args.branding.contextEyebrow}
      theme={args.branding.theme}
      title={args.branding.contextTitle(args.profile)}
      body={args.branding.contextBody(args.profile)}
      actions={(
        <PathwaiButton
          href={args.baseHref}
          colorway="inverse"
          size="compact"
          theme={args.branding.theme}
          leading={<Users size={15} />}
        >
          Reset context
        </PathwaiButton>
      )}
    />
  );
}

"use client";

import { Mail } from "lucide-react";
import { useState } from "react";
import {
  PortalDropdownTrigger,
} from "@/components/portal-system/PortalDropdownPrimitives";
import {
  PortalStackDropdown,
  PortalStackOption,
} from "@/components/ui/portal-stack-dropdown";
import type { ResultsRequestOption } from "./results-request-update-ui";

export function ResultsRequestUpdateDropdown({
  options,
  onSelectRequest,
}: {
  onSelectRequest: (option: ResultsRequestOption) => void;
  options: readonly ResultsRequestOption[];
}) {
  const [open, setOpen] = useState(false);

  return (
    <PortalStackDropdown<"request">
      initial="request"
      onOpenChange={setOpen}
      open={open}
      trigger={(
        <PortalDropdownTrigger
          aria-expanded={open ? "true" : "false"}
          aria-label="Request update"
          className="min-w-[154px] justify-start"
          icon={<Mail className="h-[14px] w-[14px]" strokeWidth={1.8} />}
        >
          Request update
        </PortalDropdownTrigger>
      )}
      views={{
        request: {
          id: "request",
          title: "Choose request block",
          subtext: "Pick the ingestion model first. The member-facing prompt gets edited in the next step before you send it.",
          render: ({ close }) => options.map((option) => (
            <PortalStackOption
              key={option.type}
              description={option.description}
              label={option.label}
              onClick={() => {
                close();
                onSelectRequest(option);
              }}
            />
          )),
        },
      }}
    />
  );
}

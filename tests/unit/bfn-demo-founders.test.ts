import { describe, expect, it } from "vitest";
import {
  assertBfnDemoFounderPayloadRecordsValid,
  buildBfnDemoFounderPayloadRecords,
} from "@/lib/accelerator/demo/bfn-demo-founders";

describe("BFN demo founders", () => {
  it("builds exactly 30 deterministic, valid founders", () => {
    const records = buildBfnDemoFounderPayloadRecords();
    const validation = assertBfnDemoFounderPayloadRecordsValid(records);

    expect(records).toHaveLength(30);
    expect(validation).toHaveLength(30);
    expect(validation.every((entry) => entry.isValid)).toBe(true);
  });

  it("keeps stable unique demo ids, startup names, and emails", () => {
    const records = buildBfnDemoFounderPayloadRecords();

    const demoIds = new Set(records.map((record) => record.demoId));
    const startupNames = new Set(records.map((record) => record.startupName));
    const emails = new Set(records.map((record) => String(record.payload.email)));

    expect(demoIds.size).toBe(30);
    expect(startupNames.size).toBe(30);
    expect(emails.size).toBe(30);
  });
});

import { describe, expect, it } from "vitest";
import {
  buildAcceleratorNotificationBlockPayload,
  createAcceleratorNotificationBlockDraft,
  listAcceleratorNotificationBlockPrimitives,
  readAcceleratorNotificationBlockPrimitive,
} from "@/lib/accelerator/notifications/notification-block-primitives";

describe("notification block primitives", () => {
  it("lists the three singular block primitives in stable order", () => {
    const primitives = listAcceleratorNotificationBlockPrimitives();
    const documentBlock = primitives[1]?.previewBlock;
    if (!documentBlock || documentBlock.kind !== "upload") {
      throw new Error("Expected document primitive to use an upload block.");
    }

    expect(primitives.map((primitive) => primitive.type)).toEqual([
      "question",
      "image",
      "request",
    ]);
    expect(primitives.map((primitive) => primitive.previewBlock.kind)).toEqual([
      "question",
      "upload",
      "request",
    ]);
    expect(primitives.map((primitive) => primitive.previewBlock.metadata?.questionType ?? null)).toEqual([
      "question",
      "image",
      "request",
    ]);
    expect(primitives[0]?.previewBlock.metadata).toEqual({
      questionType: "question",
      answerType: "text",
    });
    expect(documentBlock.acceptedFileTypes).toEqual([
      "pdf",
      "doc",
      "docx",
      "ppt",
      "pptx",
      "xls",
      "xlsx",
      "csv",
    ]);
  });

  it("builds a one-time notification payload from the selected primitive", () => {
    const draft = createAcceleratorNotificationBlockDraft("image");
    if (draft.block.kind !== "upload") {
      throw new Error("Expected upload draft.");
    }
    draft.block.label = "Quarterly product screenshot";
    draft.block.helpText = "Upload the latest screenshot that shows the current product state.";

    const payload = buildAcceleratorNotificationBlockPayload({
      draft,
      sourceReference: "results_notification_block:image",
      targetPortalIds: ["portal-2", "portal-1", "portal-2"],
    });

    expect(payload.title).toBe("Quarterly product screenshot");
    expect(payload.requestType).toBe("one_time");
    expect(payload.launchMode).toBe("send_now");
    expect(payload.targetPortalIds).toEqual(["portal-2", "portal-1"]);
    expect(payload.ui).toEqual({
      blockType: "image",
      sourceReference: "results_notification_block:image",
    });
    expect(payload.sections).toEqual([{
      id: "section_main",
      title: "Document",
      description: null,
      blocks: [expect.objectContaining({
        id: "image_block",
        kind: "upload",
        label: "Quarterly product screenshot",
        acceptedFileTypes: [
          "pdf",
          "doc",
          "docx",
          "ppt",
          "pptx",
          "xls",
          "xlsx",
          "csv",
        ],
        metadata: {
          questionType: "image",
        },
      })],
    }]);
  });

  it("returns request primitive details for downstream UI and delivery layers", () => {
    expect(readAcceleratorNotificationBlockPrimitive("request")).toEqual(expect.objectContaining({
      label: "Request",
      notificationTitle: "Request",
      slug: "results-single-block-request",
      previewBlock: expect.objectContaining({
        id: "request_block",
        kind: "request",
      }),
    }));
  });
});

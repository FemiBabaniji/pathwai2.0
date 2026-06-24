import type { DocumentEngine } from "../types";
import { digestBinary } from "../binary";
import { buildBundleZip } from "./bundle-zip";

const MANUS_API_BASE_URL = (
  process.env.MANUS_API_BASE_URL
  || "https://api.manus.ai"
).replace(/\/+$/, "");
const MANUS_AGENT_PROFILE = process.env.MANUS_DOCUMENT_GENERATION_AGENT_PROFILE || "manus-1.6";
const MANUS_TIMEOUT_MS = Number.parseInt(
  process.env.MANUS_DOCUMENT_GENERATION_TIMEOUT_MS || "300000",
  10,
);
const MANUS_POLL_INTERVAL_MS = 2_000;

type ManusFileUploadResponse = {
  ok: boolean;
  upload_url: string;
  file: {
    id: string;
  };
};

type ManusFileDetailResponse = {
  ok: boolean;
  file: {
    status: string;
    error_message?: string | null;
  };
};

type ManusTaskCreateResponse = {
  ok: boolean;
  task_id: string;
};

type ManusTaskMessagesResponse = {
  ok: boolean;
  messages: Array<{
    type?: string;
    assistant_message?: {
      attachments?: Array<{
        content_type?: string | null;
        filename?: string | null;
        type?: string | null;
        url?: string | null;
      }>;
      content?: string | null;
    };
    error_message?: {
      content?: string | null;
    };
    status_update?: {
      agent_status?: string | null;
      description?: string | null;
      brief?: string | null;
    };
  }>;
};

export function hasManusDocumentEngineConfig() {
  return Boolean(process.env.MANUS_API_KEY);
}

export function createManusDocumentEngine(): DocumentEngine {
  return {
    brief: {
      provider: "manus",
      label: "Manus",
    },
    async bundle(bundle, context) {
      const archiveName = `${context.templateId}.zip`;
      const archiveBytes = await buildBundleZip({
        bundle,
        rootFolder: "bundle",
      });
      const fileId = await uploadBundleToManus(archiveName, archiveBytes);
      const taskId = await createManusTask({
        archiveName,
        fileId,
        templateId: context.templateId,
      });
      const attachment = await waitForManusPdf(taskId);
      const response = await fetch(attachment.url, {
        headers: attachment.contentType
          ? { Accept: attachment.contentType }
          : undefined,
      });
      if (!response.ok) {
        throw new Error(`Manus PDF download failed with status ${response.status}.`);
      }
      const bytes = new Uint8Array(await response.arrayBuffer());
      return digestBinary(bytes);
    },
  };
}

async function uploadBundleToManus(filename: string, bytes: Uint8Array) {
  const upload = await manusJson<ManusFileUploadResponse>("/v2/file.upload", {
    method: "POST",
    body: JSON.stringify({ filename }),
  });
  await manusUpload(upload.upload_url, bytes);
  const deadline = Date.now() + MANUS_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const detail = await manusJson<ManusFileDetailResponse>(
      `/v2/file.detail?file_id=${encodeURIComponent(upload.file.id)}`,
    );
    if (detail.file.status === "uploaded") {
      return upload.file.id;
    }
    if (detail.file.status === "error") {
      throw new Error(detail.file.error_message || "Manus failed to ingest the bundle upload.");
    }
    await wait(MANUS_POLL_INTERVAL_MS);
  }

  throw new Error("Timed out waiting for Manus bundle upload.");
}

async function createManusTask(args: {
  archiveName: string;
  fileId: string;
  templateId: string;
}) {
  const prompt = [
    `Generate a single PDF for template ${args.templateId}.`,
    `Use the attached archive ${args.archiveName} as the full source bundle.`,
    "Unpack the archive, read bundle/prompt.md first, and follow it exactly.",
    "Use the JSON files inside the bundle for founder content, preserve the bundle order, and return one PDF attachment only.",
  ].join(" ");
  const response = await manusJson<ManusTaskCreateResponse>("/v2/task.create", {
    method: "POST",
    body: JSON.stringify({
      agent_profile: MANUS_AGENT_PROFILE,
      interactive_mode: false,
      hide_in_task_list: true,
      message: {
        content: [
          { type: "text", text: prompt },
          { type: "file", file_id: args.fileId },
        ],
      },
    }),
  });
  return response.task_id;
}

async function waitForManusPdf(taskId: string) {
  const deadline = Date.now() + MANUS_TIMEOUT_MS;

  while (Date.now() < deadline) {
    const payload = await manusJson<ManusTaskMessagesResponse>(
      `/v2/task.listMessages?task_id=${encodeURIComponent(taskId)}&order=desc&limit=50`,
    );
    const pdfAttachment = findManusPdfAttachment(payload.messages);
    if (pdfAttachment) {
      return pdfAttachment;
    }

    const fatalError = payload.messages.find((message) => message.type === "error_message");
    if (fatalError?.error_message?.content) {
      throw new Error(fatalError.error_message.content);
    }

    const latestStatus = payload.messages.find((message) => message.type === "status_update");
    if (latestStatus?.status_update?.agent_status === "waiting") {
      throw new Error(latestStatus.status_update.description || "Manus paused waiting for input.");
    }
    if (latestStatus?.status_update?.agent_status === "error") {
      throw new Error(latestStatus.status_update.description || "Manus task failed.");
    }
    await wait(MANUS_POLL_INTERVAL_MS);
  }

  throw new Error("Timed out waiting for Manus to generate a PDF.");
}

function findManusPdfAttachment(messages: ManusTaskMessagesResponse["messages"]) {
  for (const message of messages) {
    if (message.type !== "assistant_message") continue;
    for (const attachment of message.assistant_message?.attachments ?? []) {
      if (!attachment.url) continue;
      if (attachment.content_type === "application/pdf") {
        return {
          url: attachment.url,
          contentType: attachment.content_type,
        };
      }
      if (attachment.filename?.toLowerCase().endsWith(".pdf")) {
        return {
          url: attachment.url,
          contentType: attachment.content_type ?? "application/pdf",
        };
      }
    }
  }
  return null;
}

async function manusJson<T>(path: string, init?: RequestInit): Promise<T> {
  if (!process.env.MANUS_API_KEY) {
    throw new Error("Manus API key is not configured.");
  }

  const response = await fetch(`${MANUS_API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      "x-manus-api-key": process.env.MANUS_API_KEY,
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Manus request failed (${response.status}): ${text || response.statusText}`);
  }
  return response.json() as Promise<T>;
}

async function manusUpload(uploadUrl: string, bytes: Uint8Array) {
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "application/zip",
    },
    body: bytes,
  });
  if (!response.ok) {
    throw new Error(`Manus bundle upload failed with status ${response.status}.`);
  }
}

function wait(ms: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

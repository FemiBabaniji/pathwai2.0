import type { MeetingRecording } from "@/types/integration";
import { getLogger, serializeError } from "@/lib/observability/logger";

const ZOOM_API_BASE = "https://api.zoom.us/v2";

type ZoomRecordingsResponse = { meetings: ZoomMeeting[]; next_page_token?: string };

type ZoomMeeting = {
  id: string;
  uuid: string;
  topic: string;
  start_time: string;
  duration: number;
  host_email: string;
  recording_files: ZoomRecordingFile[];
};

type ZoomRecordingFile = {
  id: string;
  file_type: string;
  file_extension: string;
  download_url: string;
  recording_type: string;
  status: string;
};

export type ZoomSyncOptions = {
  accessToken: string;
  lastSyncAt?: string | null;
  maxResults?: number;
};

export type ZoomSyncResult = {
  success: boolean;
  recordings: MeetingRecording[];
  errors: string[];
};

/**
 * Fetch meeting recordings with transcripts
 */
export async function fetchZoomRecordings(options: ZoomSyncOptions): Promise<ZoomSyncResult> {
  const { accessToken, lastSyncAt, maxResults = 30 } = options;

  const errors: string[] = [];
  const recordings: MeetingRecording[] = [];

  try {
    const from = lastSyncAt
      ? new Date(lastSyncAt).toISOString().split("T")[0]
      : getDateDaysAgo(30);
    const to = new Date().toISOString().split("T")[0];

    const url = new URL(`${ZOOM_API_BASE}/users/me/recordings`);
    url.searchParams.set("from", from);
    url.searchParams.set("to", to);
    url.searchParams.set("page_size", String(maxResults));

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        recordings: [],
        errors: [`Failed to fetch recordings: ${response.status} - ${errorText}`],
      };
    }

    const data: ZoomRecordingsResponse = await response.json();

    for (const meeting of data.meetings) {
      try {
        const transcriptFile = meeting.recording_files.find(
          (f) => f.file_type === "TRANSCRIPT" && f.status === "completed",
        );

        const vttFile = meeting.recording_files.find(
          (f) => f.recording_type === "audio_transcript" && f.status === "completed",
        );

        let transcript: string | undefined;

        if (transcriptFile || vttFile) {
          const transcriptUrl = (transcriptFile || vttFile)!.download_url;
          transcript = await downloadTranscript(accessToken, transcriptUrl);
        }

        recordings.push({
          id: meeting.uuid,
          meetingId: meeting.id,
          topic: meeting.topic,
          startTime: meeting.start_time,
          duration: meeting.duration,
          hostEmail: meeting.host_email,
          transcript,
        });
      } catch (error) {
        errors.push(`Failed to process meeting ${meeting.id}: ${error}`);
      }
    }

    return {
      success: true,
      recordings,
      errors,
    };
  } catch (error) {
    return {
      success: false,
      recordings: [],
      errors: [`Zoom sync failed: ${error}`],
    };
  }
}

async function downloadTranscript(accessToken: string, url: string): Promise<string | undefined> {
  try {
    const downloadUrl = new URL(url);
    downloadUrl.searchParams.set("access_token", accessToken);

    const response = await fetch(downloadUrl.toString());

    if (!response.ok) {
      getLogger({ component: "integrations.zoom" }).warn(
        { statusCode: response.status },
        "Failed to download Zoom transcript",
      );
      return undefined;
    }

    const content = await response.text();

    if (url.includes(".vtt") || content.startsWith("WEBVTT")) {
      return parseVttToText(content);
    }

    return content;
  } catch (error) {
    getLogger({ component: "integrations.zoom" }).warn(
      { err: serializeError(error) },
      "Zoom transcript download error",
    );
    return undefined;
  }
}

function parseVttToText(vtt: string): string {
  const lines = vtt.split("\n");
  const textLines: string[] = [];
  let currentSpeaker = "";

  for (const line of lines) {
    const trimmed = line.trim();

    if (
      trimmed === "WEBVTT" ||
      trimmed === "" ||
      trimmed.match(/^\d{2}:\d{2}/) ||
      trimmed.match(/^NOTE/)
    ) {
      continue;
    }

    const speakerMatch = trimmed.match(/^([^:]+):\s*(.*)$/);
    if (speakerMatch) {
      const [, speaker, text] = speakerMatch;
      if (speaker !== currentSpeaker) {
        currentSpeaker = speaker;
        textLines.push(`\n${speaker}:`);
      }
      if (text) {
        textLines.push(text);
      }
    } else {
      textLines.push(trimmed);
    }
  }

  return textLines.join(" ").replace(/\s+/g, " ").trim();
}

function getDateDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split("T")[0];
}

export async function fetchMeetingDetails(
  accessToken: string,
  meetingId: string
): Promise<{
  topic: string;
  startTime: string;
  duration: number;
  participants?: { name: string; email?: string }[];
} | null> {
  try {
    const response = await fetch(`${ZOOM_API_BASE}/meetings/${meetingId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) return null;

    const data = await response.json();
    return {
      topic: data.topic,
      startTime: data.start_time,
      duration: data.duration,
    };
  } catch {
    return null;
  }
}

export async function fetchMeetingParticipants(accessToken: string, meetingUuid: string): Promise<string[]> {
  try {
    const encodedUuid = encodeURIComponent(encodeURIComponent(meetingUuid));
    const response = await fetch(
      `${ZOOM_API_BASE}/past_meetings/${encodedUuid}/participants`,
      { headers: { Authorization: `Bearer ${accessToken}` } },
    );

    if (!response.ok) return [];

    const data = await response.json();
    return (data.participants || []).map((p: { name: string }) => p.name);
  } catch {
    return [];
  }
}

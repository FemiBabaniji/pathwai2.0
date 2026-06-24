import type { ClientPortalSolutionDraft, ClientPortalSolutionDraftUpdate } from "./types";

export type ClientPortalDraftEditorUpdateArgs = {
  draft: ClientPortalSolutionDraft;
  update: ClientPortalSolutionDraftUpdate;
  actorUserId: string | null;
};

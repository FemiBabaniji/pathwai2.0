import type {
  PortalAccessFailure,
  PortalAccessSuccess,
  PortalParticipantAccessState,
} from "@/lib/public-runtime/contracts/participant-access-state";

export type PortalAccessEngagementRow = {
  id: string;
  slug: string;
  name: string;
  tenant_id?: string | null;
  phase?: string | null;
  value?: number | null;
  currency?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  updated_at?: string | null;
  theme?: string | null;
  client_id?: string | null;
  owner_id?: string | null;
  share_token?: string | null;
  share_token_expires_at?: string | null;
  share_token_revoked_at?: string | null;
};

export type PortalParticipantAccessRow = {
  id: string;
  name?: string | null;
  user_id?: string | null;
  email?: string | null;
  role?: string | null;
  joined_at?: string | null;
  last_active_at?: string | null;
  client_contact_id?: string | null;
};

export type PortalInvitationRow = {
  id: string;
  engagement_id: string;
  email: string;
  name: string;
  role: string;
  invited_by?: string | null;
  invited_at: string;
  expires_at: string;
  accepted_at?: string | null;
  revoked_at?: string | null;
};

export type PortalAccessResult =
  | PortalAccessSuccess<PortalAccessEngagementRow>
  | PortalAccessFailure;

export type { PortalParticipantAccessState };

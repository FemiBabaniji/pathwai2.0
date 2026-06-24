export type AcceleratorPacketPatchSource =
  | "founder_intake"
  | "accelerator_intake"
  | "airtable_ingestion"
  | "operator_update"
  | "founder_portal_update"
  | "ai_enrichment"
  | "portal_upload";

export type AcceleratorPacketOwnershipContext = {
  source: AcceleratorPacketPatchSource;
  founderClaimed?: boolean | null;
};

export type AcceleratorPacketOwnershipPermissions = {
  allowFounderProfile: boolean;
  allowFounderProgram: boolean;
  allowProgramAdmin: boolean;
  allowResources: boolean;
  allowTeam: boolean;
  allowFleet: boolean;
  allowBranding: boolean;
  allowQuestionnaires: boolean;
};

export function resolveAcceleratorPacketOwnershipPermissions(
  ownership: AcceleratorPacketOwnershipContext,
): AcceleratorPacketOwnershipPermissions {
  switch (ownership.source) {
    case "founder_intake":
    case "accelerator_intake":
      return {
        allowFounderProfile: true,
        allowFounderProgram: true,
        allowProgramAdmin: true,
        allowResources: true,
        allowTeam: true,
        allowFleet: false,
        allowBranding: false,
        allowQuestionnaires: true,
      };
    case "airtable_ingestion":
      return ownership.founderClaimed
        ? {
            allowFounderProfile: false,
            allowFounderProgram: false,
            allowProgramAdmin: true,
            allowResources: false,
            allowTeam: false,
            allowFleet: false,
            allowBranding: false,
            allowQuestionnaires: true,
          }
        : {
            allowFounderProfile: true,
            allowFounderProgram: true,
            allowProgramAdmin: true,
            allowResources: true,
            allowTeam: true,
            allowFleet: false,
            allowBranding: false,
            allowQuestionnaires: true,
          };
    case "founder_portal_update":
    case "ai_enrichment":
      return {
        allowFounderProfile: true,
        allowFounderProgram: true,
        allowProgramAdmin: false,
        allowResources: true,
        allowTeam: true,
        allowFleet: false,
        allowBranding: false,
        allowQuestionnaires: true,
      };
    case "portal_upload":
      return {
        allowFounderProfile: false,
        allowFounderProgram: false,
        allowProgramAdmin: false,
        allowResources: true,
        allowTeam: false,
        allowFleet: false,
        allowBranding: false,
        allowQuestionnaires: false,
      };
    case "operator_update":
    default:
      return {
        allowFounderProfile: true,
        allowFounderProgram: true,
        allowProgramAdmin: true,
        allowResources: true,
        allowTeam: true,
        allowFleet: true,
        allowBranding: true,
        allowQuestionnaires: true,
      };
  }
}

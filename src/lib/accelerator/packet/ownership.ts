import {
  BRANDING_KEYS,
  DOCUMENT_KEYS,
  FLEET_KEYS,
  FOUNDER_KEYS,
  NETWORKING_KEYS,
  PITCH_KEYS,
  PROGRAM_ADMIN_KEYS,
  PROGRAM_FOUNDER_KEYS,
  QUESTIONNAIRE_KEYS,
  STARTUP_KEYS,
  TEAM_KEYS,
  TRACTION_KEYS,
} from "./ownership-keys";
import {
  resolveAcceleratorPacketOwnershipPermissions,
  type AcceleratorPacketOwnershipContext,
} from "./ownership-permissions";
import { findAcceleratorPortalStateAccessFieldByPacketField } from "@/lib/accelerator/portal-state-gated-fields";
import { resolvePortfolioCanonicalFieldAccessGate } from "@/lib/accelerator/trust-policy/field-policy";

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function pickAllowedKeys(record: JsonRecord, allowedKeys: string[]) {
  const next: JsonRecord = {};
  for (const key of allowedKeys) {
    if (key in record) {
      next[key] = record[key];
    }
  }
  return next;
}

function splitSectionKeys(args: {
  section: string;
  record: JsonRecord;
  allowedKeys: readonly string[];
}) {
  const nextAllowed: JsonRecord = {};
  const nextGated: JsonRecord = {};

  for (const key of args.allowedKeys) {
    if (!(key in args.record)) {
      continue;
    }

    const gatedField = findAcceleratorPortalStateAccessFieldByPacketField({
      section: args.section,
      key,
    });
    if (
      gatedField
      && resolvePortfolioCanonicalFieldAccessGate(gatedField.canonicalPath)
    ) {
      nextGated[gatedField.canonicalPath] = args.record[key];
      continue;
    }

    nextAllowed[key] = args.record[key];
  }

  return {
    allowed: nextAllowed,
    gated: nextGated,
  };
}

function assignIfPresent(target: JsonRecord, key: string, value: JsonRecord) {
  if (Object.keys(value).length > 0) {
    target[key] = value;
  }
}

export {
  resolveAcceleratorPacketOwnershipPermissions,
} from "./ownership-permissions";
export type {
  AcceleratorPacketOwnershipContext,
  AcceleratorPacketPatchSource,
} from "./ownership-permissions";

export function applyAcceleratorPacketOwnership(args: {
  patch: unknown;
  ownership: AcceleratorPacketOwnershipContext;
}) {
  return splitAcceleratorPacketOwnership(args).allowedPatch;
}

export function splitAcceleratorPacketOwnership(args: {
  patch: unknown;
  ownership: AcceleratorPacketOwnershipContext;
}) {
  const patchRecord = asRecord(args.patch);
  const permissions = resolveAcceleratorPacketOwnershipPermissions(args.ownership);
  const allowedPatch: JsonRecord = {};
  const gatedPatch: JsonRecord = {};

  const founder = splitSectionKeys({
    section: "founder",
    record: asRecord(patchRecord.founder),
    allowedKeys: permissions.allowFounderProfile ? [...FOUNDER_KEYS] : [],
  });
  const startup = splitSectionKeys({
    section: "startup",
    record: asRecord(patchRecord.startup),
    allowedKeys: permissions.allowFounderProfile ? [...STARTUP_KEYS] : [],
  });
  const pitch = splitSectionKeys({
    section: "pitch",
    record: asRecord(patchRecord.pitch),
    allowedKeys: permissions.allowFounderProfile ? [...PITCH_KEYS] : [],
  });
  const traction = splitSectionKeys({
    section: "traction",
    record: asRecord(patchRecord.traction),
    allowedKeys: permissions.allowFounderProfile ? [...TRACTION_KEYS] : [],
  });
  const networking = splitSectionKeys({
    section: "networking",
    record: asRecord(patchRecord.networking),
    allowedKeys: permissions.allowFounderProfile ? [...NETWORKING_KEYS] : [],
  });
  assignIfPresent(allowedPatch, "founder", founder.allowed);
  assignIfPresent(allowedPatch, "startup", startup.allowed);
  assignIfPresent(allowedPatch, "pitch", pitch.allowed);
  assignIfPresent(allowedPatch, "traction", traction.allowed);
  assignIfPresent(allowedPatch, "networking", networking.allowed);
  Object.assign(gatedPatch, founder.gated, startup.gated, pitch.gated, traction.gated, networking.gated);

  if (permissions.allowTeam) {
    assignIfPresent(allowedPatch, "team", pickAllowedKeys(asRecord(patchRecord.team), [...TEAM_KEYS]));
  }

  if (permissions.allowResources) {
    assignIfPresent(allowedPatch, "documents", pickAllowedKeys(asRecord(patchRecord.documents), [...DOCUMENT_KEYS]));
  }

  const allowedProgramKeys = [
    ...(permissions.allowFounderProgram ? PROGRAM_FOUNDER_KEYS : []),
    ...(permissions.allowProgramAdmin ? PROGRAM_ADMIN_KEYS : []),
  ];
  const programSplit = splitSectionKeys({
    section: "program",
    record: asRecord(patchRecord.program),
    allowedKeys: allowedProgramKeys,
  });
  assignIfPresent(allowedPatch, "program", programSplit.allowed);
  Object.assign(gatedPatch, programSplit.gated);

  if (permissions.allowFleet) {
    assignIfPresent(allowedPatch, "fleet", pickAllowedKeys(asRecord(patchRecord.fleet), [...FLEET_KEYS]));
  }

  if (permissions.allowBranding) {
    assignIfPresent(allowedPatch, "branding", pickAllowedKeys(asRecord(patchRecord.branding), [...BRANDING_KEYS]));
  }

  if (permissions.allowQuestionnaires) {
    assignIfPresent(allowedPatch, "questionnaires", pickAllowedKeys(asRecord(patchRecord.questionnaires), [...QUESTIONNAIRE_KEYS]));
  }

  return {
    allowedPatch,
    gatedPatch,
  };
}

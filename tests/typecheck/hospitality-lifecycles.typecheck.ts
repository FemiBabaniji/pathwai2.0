import type { HospitalityAudienceLifecycleRecord } from "@/lib/hospitality/domain/lifecycle-record";
import type { LifecycleStageOf } from "@/lib/hospitality/lifecycles/types";

const ownerStage: LifecycleStageOf<"owners"> = "inquiry";
void ownerStage;

const corporateStage: LifecycleStageOf<"corporate"> = "master_agreement";
void corporateStage;

const cleanerRecord: HospitalityAudienceLifecycleRecord<"cleaners"> = {
  id: "record-cleaner-1",
  tenantId: "tenant-1",
  recordType: "cleaner_assignment",
  subjectId: null,
  ownerContactId: null,
  sourceIntakePacketId: null,
  stage: "assigned",
  qualificationStatus: "in_review",
  readinessStatus: "not_ready",
  priorityScore: null,
  blockedReason: null,
  blockers: [],
  nextAction: null,
  assignedOperatorId: null,
  documents: [],
  bookingState: null,
  signatureState: null,
  createdAt: "2026-04-26T00:00:00.000Z",
  updatedAt: "2026-04-26T00:00:00.000Z",
};
void cleanerRecord;

// @ts-expect-error investor stage keys are not valid for cleaner records
const badCleanerStage: LifecycleStageOf<"cleaners"> = "commitment";
void badCleanerStage;

const badCleanerRecord: HospitalityAudienceLifecycleRecord<"cleaners"> = {
  ...cleanerRecord,
  // @ts-expect-error cleaner records cannot carry owner stages
  stage: "management_agreement",
};
void badCleanerRecord;

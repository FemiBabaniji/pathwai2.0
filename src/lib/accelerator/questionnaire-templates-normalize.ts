import type {
  AcceleratorQuestionnaireSection,
  AcceleratorQuestionnaireTemplateRecord,
  QuestionnaireTemplateRow,
} from "./questionnaire-templates-shared";
import { normalizeAirtableConfig, normalizeDistributionConfig, normalizeUiConfig } from "./questionnaire-templates-normalize-config";
import { normalizeSection } from "./questionnaire-templates-normalize-sections";
import {
  asRecord,
  asRecordArray,
  normalizeDeliveryMode,
  normalizeTemplateKind,
  normalizeTemplateStatus,
  readString,
} from "./questionnaire-templates-normalize-shared";

export function mapRow(row: QuestionnaireTemplateRow): AcceleratorQuestionnaireTemplateRecord {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    questionnaireSlug: row.questionnaire_slug,
    kind: normalizeTemplateKind(row.kind),
    deliveryMode: normalizeDeliveryMode(row.delivery_mode),
    status: normalizeTemplateStatus(row.status),
    title: row.title,
    description: readString(row.description) ?? "",
    sections: asRecordArray(row.sections_json)
      .map((section, index) => normalizeSection(section, index))
      .filter((section): section is AcceleratorQuestionnaireSection => Boolean(section)),
    distribution: normalizeDistributionConfig(row.distribution_json),
    integration: {
      airtable: normalizeAirtableConfig(asRecord(row.integration_json).airtable),
    },
    ui: normalizeUiConfig(row.ui_json),
    metadata: asRecord(row.metadata_json),
    createdBy: readString(row.created_by),
    updatedBy: readString(row.updated_by),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

export function normalizeAcceleratorQuestionnaireTemplateRecord(value: unknown): AcceleratorQuestionnaireTemplateRecord | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  try {
    return mapRow(value as QuestionnaireTemplateRow);
  } catch {
    return null;
  }
}

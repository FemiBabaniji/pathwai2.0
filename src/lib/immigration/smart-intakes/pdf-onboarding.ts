import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { JSDOM } from "jsdom";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRawStream,
  PDFString,
  decodePDFRawStream,
} from "pdf-lib";
import { loadCanonicalImmigrationBankDocument } from "./canonical-bank-import";
import type {
  OfficialFormPackageRequirement,
  OfficialFormPackageXfaPath,
  OfficialImmigrationFormPackage,
} from "./official-form-packages";
import type { JsonRecord } from "./types";
import {
  readSmartIntakePdfGenerationCapabilities,
  type SmartIntakePdfWorkflowKind,
} from "./pdf-capabilities";

type XmlEncoding = "utf-8" | "utf-16le" | "utf-16be";
const PYTHON_XFA_RUNTIME_PACKAGES = [
  "pikepdf==10.5.1",
  "lxml==6.1.0",
] as const;

type PythonInspectionResult = {
  template_xml?: string | null;
  datasets_xml?: string | null;
  acro_field_names?: string[];
  warnings?: string[];
};

let cachedPythonExecutable: string | null | undefined;

export type ImmigrationPdfInspection = {
  assetChecksum: string;
  formTechnology: "xfa" | "acroform" | "xfa_and_acroform" | "unknown";
  acroFieldNames: readonly string[];
  hasBarcodeSignal: boolean;
  templatePacketFound: boolean;
  datasetsPacketFound: boolean;
  xfaPaths: readonly OfficialFormPackageXfaPath[];
  warnings: readonly string[];
};

export type ImmigrationOfficialPackageScaffoldOptions = {
  officialFormCode: string;
  slug?: string | null;
  title?: string | null;
  versionLabel: string;
  effectiveDate: string;
  sourceUrl: string;
  assetFileName: string;
  assetStoragePath: string;
  answerScopeStrategy: OfficialImmigrationFormPackage["answerScopeStrategy"];
  workflowKind?: SmartIntakePdfWorkflowKind | null;
  capabilityNotes?: readonly string[];
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeFormCode(value: string) {
  return normalizeWhitespace(
    value
      .replace(/\(\d+\)\s*$/, "")
      .replace(/\s+/g, " ")
      .toUpperCase(),
  );
}

function slugifyFormCode(formCode: string) {
  const normalized = normalizeFormCode(formCode);
  const immMatch = normalized.match(/^([A-Z]+)\s+(\d+)(?:\s+([A-Z0-9]+))?$/);
  if (immMatch) {
    const prefix = immMatch[1]?.toLowerCase() ?? "form";
    const digits = immMatch[2] ?? "";
    const suffix = immMatch[3]?.toLowerCase();
    return suffix ? `${prefix}${digits}-${suffix}` : `${prefix}${digits}`;
  }

  return normalized
    .replace(/[()]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeDatasetPath(value: string | null) {
  if (!value) {
    return null;
  }

  if (value.startsWith("$record/")) {
    return value;
  }

  return value
    .replace(/^xfa:data\/?/i, "$record/")
    .replace(/^data\/?/i, "$record/")
    .replace(/^\/+/, "$record/");
}

function localName(element: Element) {
  return element.localName ?? element.tagName.split(":").pop() ?? element.tagName;
}

function buildPythonPathList() {
  const candidatePaths = [
    join(process.cwd(), "tmp", "python-bundled-deps"),
  ];

  const existingPaths = (process.env.PYTHONPATH ?? "")
    .split(delimiter)
    .map((entry) => entry.trim())
    .filter(Boolean);

  return [...new Set([
    ...candidatePaths.filter((entry) => existsSync(entry)),
    ...existingPaths,
  ])];
}

function buildPythonEnv() {
  return {
    ...process.env,
    PYTHONPATH: buildPythonPathList().join(delimiter),
  };
}

function probePythonXfaRuntime(candidate: string, env: NodeJS.ProcessEnv) {
  const probe = spawnSync(candidate, ["-c", "import lxml, pikepdf; print('ok')"], {
    env,
    encoding: "utf8",
    timeout: 30_000,
  });

  return probe.status === 0 && probe.stdout.includes("ok");
}

function installPythonXfaRuntime(candidate: string, env: NodeJS.ProcessEnv) {
  const targetDir = join(process.cwd(), "tmp", "python-bundled-deps");
  const install = spawnSync(candidate, [
    "-m",
    "pip",
    "install",
    "--disable-pip-version-check",
    "--target",
    targetDir,
    ...PYTHON_XFA_RUNTIME_PACKAGES,
  ], {
    env,
    encoding: "utf8",
    timeout: 300_000,
  });

  if (install.error) {
    throw install.error;
  }
  if (install.status !== 0) {
    const stderr = install.stderr?.trim();
    const stdout = install.stdout?.trim();
    throw new Error(stderr || stdout || `Failed to install Python XFA runtime packages with ${candidate}.`);
  }
}

function resolvePythonExecutable() {
  if (cachedPythonExecutable !== undefined) {
    return cachedPythonExecutable;
  }

  const candidates = [
    readString(process.env.CODEX_BUNDLED_PYTHON),
    readString(process.env.PYTHON),
    readString(process.env.PYTHON3),
    process.env.HOME ? join(process.env.HOME, ".cache", "codex-runtimes", "codex-primary-runtime", "dependencies", "python", "bin", "python3") : null,
    "python3",
    "python",
  ].filter((entry): entry is string => Boolean(entry));

  const env = buildPythonEnv();
  for (const candidate of [...new Set(candidates)]) {
    if (probePythonXfaRuntime(candidate, env)) {
      cachedPythonExecutable = candidate;
      return candidate;
    }
  }

  for (const candidate of [...new Set(candidates)]) {
    try {
      installPythonXfaRuntime(candidate, env);
      if (probePythonXfaRuntime(candidate, buildPythonEnv())) {
        cachedPythonExecutable = candidate;
        return candidate;
      }
    } catch {
      // Try the next candidate.
    }
  }

  cachedPythonExecutable = null;
  return null;
}

function detectXmlEncoding(bytes: Uint8Array) {
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return {
      encoding: "utf-16be" as const,
      hasBom: true,
    };
  }

  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return {
      encoding: "utf-16le" as const,
      hasBom: true,
    };
  }

  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return {
      encoding: "utf-8" as const,
      hasBom: true,
    };
  }

  const probe = Buffer.from(bytes.slice(0, Math.min(bytes.length, 256))).toString("utf8");
  const declared = probe.match(/encoding=["']([^"']+)["']/i)?.[1]?.toLowerCase() ?? null;
  if (declared === "utf-16" || declared === "utf-16le") {
    return {
      encoding: "utf-16le" as const,
      hasBom: false,
    };
  }
  if (declared === "utf-16be") {
    return {
      encoding: "utf-16be" as const,
      hasBom: false,
    };
  }

  return {
    encoding: "utf-8" as const,
    hasBom: false,
  };
}

function decodeXml(bytes: Uint8Array) {
  const { encoding, hasBom } = detectXmlEncoding(bytes);

  if (encoding === "utf-16be") {
    const view = Buffer.from(bytes.slice(hasBom ? 2 : 0));
    const swapped = Buffer.alloc(view.length);
    for (let index = 0; index < view.length; index += 2) {
      swapped[index] = view[index + 1] ?? 0;
      swapped[index + 1] = view[index];
    }
    return {
      encoding,
      hasBom,
      text: swapped.toString("utf16le"),
    };
  }

  const text = Buffer.from(bytes.slice(hasBom && encoding === "utf-8" ? 3 : hasBom ? 2 : 0)).toString(
    encoding === "utf-8" ? "utf8" : "utf16le",
  );

  return {
    encoding,
    hasBom,
    text,
  };
}

function readXfaPacketXml(args: {
  xfaEntry: PDFArray | PDFRawStream;
  packetName: "template" | "datasets";
}) {
  if (args.xfaEntry instanceof PDFArray) {
    for (let index = 0; index < args.xfaEntry.size() - 1; index += 2) {
      const currentPacketName = args.xfaEntry.lookupMaybe(index, PDFString, PDFHexString)?.decodeText()?.toLowerCase() ?? null;
      if (currentPacketName !== args.packetName) {
        continue;
      }

      const packet = args.xfaEntry.lookup(index + 1, PDFRawStream);
      return decodeXml(decodePDFRawStream(packet).decode()).text;
    }
    return null;
  }

  const xml = decodeXml(decodePDFRawStream(args.xfaEntry).decode()).text;
  const match = xml.match(new RegExp(`(<([A-Za-z0-9:_-]*${args.packetName})\\b[^>]*>[\\s\\S]*?<\\/\\2>)`, "i"));
  return match?.[1] ?? null;
}

function inferFieldType(field: Element) {
  const kind = localName(field);
  if (kind === "exclGroup") {
    return "checkbox";
  }

  const descendants = [field, ...Array.from(field.getElementsByTagName("*"))];
  if (descendants.some((element) => localName(element) === "dateTimeEdit")) {
    return "date";
  }
  if (descendants.some((element) => localName(element) === "checkButton")) {
    return "checkbox";
  }
  if (descendants.some((element) => localName(element) === "choiceList")) {
    return "select";
  }
  if (descendants.some((element) => localName(element) === "numericEdit")) {
    return "number";
  }

  return "text";
}

function isRepeatableSomNode(element: Element) {
  return Array.from(element.children).some((child) => {
    if (localName(child) !== "occur") {
      return false;
    }

    const max = readString(child.getAttribute("max"));
    if (!max) {
      return false;
    }

    if (max === "-1" || max.toLowerCase() === "unbounded") {
      return true;
    }

    const parsed = Number.parseInt(max, 10);
    return Number.isFinite(parsed) && parsed > 1;
  });
}

function isRequiredSomField(element: Element) {
  return Array.from(element.getElementsByTagName("*")).some((child) => (
    localName(child) === "validate"
    && readString(child.getAttribute("nullTest"))?.toLowerCase() === "error"
  ));
}

function findBoundDatasetPath(element: Element) {
  const descendants = [element, ...Array.from(element.getElementsByTagName("*"))];
  for (const child of descendants) {
    if (localName(child) !== "bind") {
      continue;
    }

    const ref = readString(child.getAttribute("ref"))
      ?? readString(child.getAttribute("nodeset"))
      ?? readString(child.getAttribute("match"));
    if (ref) {
      return normalizeDatasetPath(ref);
    }
  }

  return null;
}

function extractXfaFieldCatalogFromTemplate(templateXml: string) {
  const document = new JSDOM(templateXml, { contentType: "text/xml" }).window.document;
  const templateRoot = document.documentElement;
  if (!templateRoot) {
    return [] as OfficialFormPackageXfaPath[];
  }

  const entries: OfficialFormPackageXfaPath[] = [];
  const seenPaths = new Set<string>();

  const visit = (element: Element, pathSegments: readonly string[]) => {
    const somChildren = Array.from(element.children).filter((child) => {
      const kind = localName(child);
      const name = readString(child.getAttribute("name"));
      return Boolean(name) && (kind === "subform" || kind === "field" || kind === "exclGroup");
    });

    const siblingTotals = new Map<string, number>();
    somChildren.forEach((child) => {
      const key = `${localName(child)}:${readString(child.getAttribute("name")) ?? ""}`;
      siblingTotals.set(key, (siblingTotals.get(key) ?? 0) + 1);
    });

    const seenCounts = new Map<string, number>();
    Array.from(element.children).forEach((child) => {
      const kind = localName(child);
      const name = readString(child.getAttribute("name"));
      const isSomNode = Boolean(name) && (kind === "subform" || kind === "field" || kind === "exclGroup");
      const nextPathSegments = [...pathSegments];

      if (isSomNode && name) {
        const key = `${kind}:${name}`;
        const index = seenCounts.get(key) ?? 0;
        seenCounts.set(key, index + 1);

        const shouldShowIndex = isRepeatableSomNode(child) || (siblingTotals.get(key) ?? 0) > 1;
        nextPathSegments.push(
          isRepeatableSomNode(child)
            ? `${name}[*]`
            : shouldShowIndex
              ? `${name}[${index}]`
              : name,
        );

        if ((kind === "field" || kind === "exclGroup") && nextPathSegments.length > 0) {
          const xfaPathTemplate = nextPathSegments.join(".");
          if (!seenPaths.has(xfaPathTemplate)) {
            seenPaths.add(xfaPathTemplate);
            const datasetPath = findBoundDatasetPath(child);
            const repeatMode = xfaPathTemplate.includes("[*]") ? "repeat_group" : "single";
            entries.push({
              xfaPathTemplate,
              xfaDatasetPath: datasetPath,
              fieldType: inferFieldType(child),
              repeatMode,
              isRequired: isRequiredSomField(child),
              irccValidationJson: {},
              verificationStatus: "unverified",
            });
          }
        }
      }

      visit(child, nextPathSegments);
    });
  };

  visit(templateRoot, []);
  return entries;
}

function buildInspectionFromPackets(args: {
  assetChecksum: string;
  templatePacketXml: string | null;
  datasetsPacketXml: string | null;
  acroFieldNames: readonly string[];
  warnings: readonly string[];
}) : ImmigrationPdfInspection {
  const xfaPaths = args.templatePacketXml ? extractXfaFieldCatalogFromTemplate(args.templatePacketXml) : [];
  const warnings = [...args.warnings];
  if (args.templatePacketXml && xfaPaths.length === 0) {
    warnings.push("The XFA template packet was read, but no named field paths were extracted.");
  }

  const formTechnology = args.templatePacketXml
    ? args.acroFieldNames.length > 0
      ? "xfa_and_acroform"
      : "xfa"
    : args.acroFieldNames.length > 0
      ? "acroform"
      : "unknown";

  const barcodeSignals = [
    ...args.acroFieldNames,
    args.templatePacketXml ?? "",
    args.datasetsPacketXml ?? "",
  ];

  return {
    assetChecksum: args.assetChecksum,
    formTechnology,
    acroFieldNames: [...args.acroFieldNames],
    hasBarcodeSignal: barcodeSignals.some((entry) => hasStrongBarcodeSignal(entry)),
    templatePacketFound: Boolean(args.templatePacketXml),
    datasetsPacketFound: Boolean(args.datasetsPacketXml),
    xfaPaths,
    warnings,
  };
}

async function inspectPdfFormAssetWithPython(sourceBytes: Uint8Array) {
  const pythonExecutable = resolvePythonExecutable();
  if (!pythonExecutable) {
    return null;
  }

  const helperPath = join(process.cwd(), "src", "lib", "immigration", "smart-intakes", "inspect_pdf_form.py");
  if (!existsSync(helperPath)) {
    return null;
  }

  const tempDir = await mkdtemp(join(tmpdir(), "smart-intake-inspect-"));
  try {
    const sourcePath = join(tempDir, "source.pdf");
    const outputPath = join(tempDir, "inspection.json");

    await writeFile(sourcePath, sourceBytes);

    const result = spawnSync(
      pythonExecutable,
      [helperPath, "--source", sourcePath, "--output", outputPath],
      {
        cwd: process.cwd(),
        env: buildPythonEnv(),
        encoding: "utf8",
        timeout: 120_000,
      },
    );

    if (result.error || result.status !== 0) {
      return null;
    }

    const payload = JSON.parse(await readFile(outputPath, "utf8")) as PythonInspectionResult;
    return buildInspectionFromPackets({
      assetChecksum: createHash("sha256").update(sourceBytes).digest("hex"),
      templatePacketXml: readString(payload.template_xml) ?? null,
      datasetsPacketXml: readString(payload.datasets_xml) ?? null,
      acroFieldNames: Array.isArray(payload.acro_field_names) ? payload.acro_field_names.filter((entry): entry is string => typeof entry === "string") : [],
      warnings: Array.isArray(payload.warnings) ? payload.warnings.filter((entry): entry is string => typeof entry === "string") : [],
    });
  } catch {
    return null;
  } finally {
    await rm(tempDir, {
      recursive: true,
      force: true,
    });
  }
}

function inferWorkflowKind(args: {
  workflowKind?: SmartIntakePdfWorkflowKind | null;
  inspection: ImmigrationPdfInspection;
}) : SmartIntakePdfWorkflowKind {
  if (args.workflowKind) {
    return args.workflowKind;
  }
  if (args.inspection.hasBarcodeSignal) {
    return "validated_barcode_pdf";
  }
  if (args.inspection.formTechnology === "acroform") {
    return "acroform_pdf";
  }
  if (args.inspection.formTechnology === "xfa" || args.inspection.formTechnology === "xfa_and_acroform") {
    return "xfa_dataset_pdf";
  }
  return "manual_supporting_artifact";
}

function hasStrongBarcodeSignal(value: string) {
  return /(2dbarcode|barcode2d|pdf417|data\s*matrix|datamatrix|qr\s*code)/i.test(value);
}

function buildPackageKey(args: {
  slug: string;
  effectiveDate: string;
}) {
  return `ircc_${args.slug.replace(/-/g, "_")}_${args.effectiveDate.replace(/-/g, "_")}`;
}

function buildConstantName(slug: string) {
  return `${slug.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "").toUpperCase()}_OFFICIAL_PACKAGE`;
}

export async function inspectPdfFormAssetBytes(sourceBytes: Uint8Array): Promise<ImmigrationPdfInspection> {
  const assetChecksum = createHash("sha256").update(sourceBytes).digest("hex");
  try {
    const pdfDoc = await PDFDocument.load(sourceBytes, {
      ignoreEncryption: true,
      updateMetadata: false,
    });

    const warnings: string[] = [];
    const acroForm = pdfDoc.catalog.lookupMaybe(PDFName.of("AcroForm"), PDFDict);
    if (!acroForm) {
      const pythonInspection = await inspectPdfFormAssetWithPython(sourceBytes);
      if (pythonInspection) {
        return pythonInspection;
      }

      return {
        assetChecksum,
        formTechnology: "unknown",
        acroFieldNames: [],
        hasBarcodeSignal: false,
        templatePacketFound: false,
        datasetsPacketFound: false,
        xfaPaths: [],
        warnings: ["The PDF does not include an AcroForm dictionary."],
      };
    }

    const xfaEntry = pdfDoc.context.lookup(acroForm.get(PDFName.of("XFA")));
    const templatePacketXml = xfaEntry instanceof PDFArray || xfaEntry instanceof PDFRawStream
      ? readXfaPacketXml({
          xfaEntry,
          packetName: "template",
        })
      : null;
    const datasetsPacketXml = xfaEntry instanceof PDFArray || xfaEntry instanceof PDFRawStream
      ? readXfaPacketXml({
          xfaEntry,
          packetName: "datasets",
        })
      : null;
    const acroFieldNames = !xfaEntry
      ? (() => {
          try {
            return pdfDoc.getForm().getFields().map((field) => field.getName());
          } catch {
            return [] as string[];
          }
        })()
      : [];

    if (xfaEntry && !templatePacketXml) {
      warnings.push("An XFA payload exists, but the template packet could not be extracted.");
    }

    const inspection = buildInspectionFromPackets({
      assetChecksum,
      templatePacketXml,
      datasetsPacketXml,
      acroFieldNames,
      warnings,
    });

    if (inspection.formTechnology !== "unknown" && (inspection.templatePacketFound || inspection.acroFieldNames.length > 0)) {
      return inspection;
    }

    const pythonInspection = await inspectPdfFormAssetWithPython(sourceBytes);
    return pythonInspection ?? inspection;
  } catch {
    const pythonInspection = await inspectPdfFormAssetWithPython(sourceBytes);
    if (pythonInspection) {
      return pythonInspection;
    }

    return {
      assetChecksum,
      formTechnology: "unknown",
      acroFieldNames: [],
      hasBarcodeSignal: false,
      templatePacketFound: false,
      datasetsPacketFound: false,
      xfaPaths: [],
      warnings: ["The PDF could not be parsed by the local PDF inspection pipeline."],
    };
  }
}

export async function buildOfficialImmigrationFormPackageScaffold(
  args: ImmigrationOfficialPackageScaffoldOptions & {
    inspection: ImmigrationPdfInspection;
  },
): Promise<OfficialImmigrationFormPackage> {
  const document = await loadCanonicalImmigrationBankDocument();
  const normalizedFormCode = normalizeFormCode(args.officialFormCode);
  const form = document.forms.find((entry) => normalizeFormCode(entry.officialFormCode) === normalizedFormCode);
  const slug = readString(args.slug) ?? form?.slug ?? slugifyFormCode(args.officialFormCode);
  const title = readString(args.title) ?? form?.title ?? args.officialFormCode;
  const relatedQuestions = document.questions
    .filter((question) => question.formCodes.some((formCode) => normalizeFormCode(formCode) === normalizedFormCode))
    .sort((left, right) => left.displayOrder - right.displayOrder);

  const workflowKind = inferWorkflowKind({
    workflowKind: args.workflowKind,
    inspection: args.inspection,
  });
  const generationCapabilities = readSmartIntakePdfGenerationCapabilities({
    pdfWorkflowKind: workflowKind,
    supportsAutomatedPdfGeneration: workflowKind !== "acroform_pdf"
      && workflowKind !== "manual_supporting_artifact"
      && workflowKind !== "external_portal_exception",
    requiresValidationWorkflow: workflowKind === "validated_xfa_pdf" || workflowKind === "validated_barcode_pdf",
    requires2dBarcode: workflowKind === "validated_barcode_pdf",
    requiresManualSignature: false,
    requiresPortalSubmission: workflowKind === "external_portal_exception",
    capabilityNotes: [...(args.capabilityNotes ?? [])],
  });

  const requirements: OfficialFormPackageRequirement[] = relatedQuestions.map((question, index) => ({
    canonicalPath: question.canonicalIdentifier,
    prompt: question.prompt,
    helpText: question.helpText,
    inputType: question.inputType,
    validationJson: question.validationJson,
    options: question.options,
    sortOrder: question.displayOrder || index + 1,
    formatterKey: null,
    mappingJson: {},
    metadata: {
      source: "official_package_scaffold",
      mappingStatus: "placeholder",
      onboardingState: "needs_mapping",
      sourceSectionKey: question.sourceSectionKey,
    },
  }));

  return {
    key: buildPackageKey({
      slug,
      effectiveDate: args.effectiveDate,
    }),
    slug,
    officialFormCode: form?.officialFormCode ?? args.officialFormCode,
    title,
    versionLabel: args.versionLabel,
    effectiveDate: args.effectiveDate,
    sourceUrl: args.sourceUrl,
    answerScopeStrategy: args.answerScopeStrategy,
    preferredPdfAdapter: args.inspection.formTechnology === "xfa" || args.inspection.formTechnology === "xfa_and_acroform"
      ? "python-pikepdf-xfa"
      : undefined,
    generationCapabilities,
    assetFileName: args.assetFileName,
    assetStoragePath: args.assetStoragePath,
    requirements,
    xfaPaths: args.inspection.xfaPaths,
    samplePayloadJson: {
      source: "official_package_scaffold",
      officialFormCode: form?.officialFormCode ?? args.officialFormCode,
      requirementCount: requirements.length,
      extractedXfaPathCount: args.inspection.xfaPaths.length,
    },
  };
}

export function renderOfficialImmigrationFormPackageScaffold(packageScaffold: OfficialImmigrationFormPackage) {
  const constantName = buildConstantName(packageScaffold.slug);
  return [
    "import type { OfficialImmigrationFormPackage } from \"@/lib/immigration/smart-intakes/official-form-packages\";",
    "",
    `export const ${constantName}: OfficialImmigrationFormPackage = ${JSON.stringify(packageScaffold, null, 2)};`,
    "",
  ].join("\n");
}

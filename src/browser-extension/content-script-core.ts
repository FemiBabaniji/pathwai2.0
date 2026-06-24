import {
  buildFieldContextFingerprint,
  buildIrccPageSignature,
  buildNearbyTextHash,
  buildOptionSignature,
  hashStableString,
  isAllowedIrccPageUrl,
  normalizeExtensionText,
} from "@/lib/immigration/browser-extension/registry";
import type {
  IrccFieldKind,
  IrccFieldLocator,
  IrccFieldOption,
  IrccPageFieldSnapshot,
  IrccResolvedFieldSuggestion,
} from "@/lib/immigration/browser-extension/types";
import type {
  IrccFieldFillResult,
  IrccPageFillResult,
  IrccPageInspectionResult,
} from "./messages";

function escapeCssValue(value: string) {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }

  return value.replace(/(["\\#.;:[\](){}>+~*^$|= ])/g, "\\$1");
}

function readText(value: string | null | undefined) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function uniqueStrings(values: readonly (string | null | undefined)[]) {
  const seen = new Set<string>();
  const output: string[] = [];

  values.forEach((value) => {
    const trimmed = readText(value);
    if (!trimmed || seen.has(trimmed)) {
      return;
    }
    seen.add(trimmed);
    output.push(trimmed);
  });

  return output;
}

function queryTextByIds(document: Document, idRefs: string | null | undefined) {
  if (!idRefs) {
    return [] as string[];
  }

  return idRefs
    .split(/\s+/g)
    .map((id) => document.getElementById(id)?.textContent ?? null)
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .map((value) => value.trim());
}

function deriveLabel(element: Element, document: Document) {
  const labelled = element as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  const labelFromLabels = Array.from(labelled.labels ?? [])
    .map((label) => readText(label.textContent))
    .find(Boolean);
  if (labelFromLabels) {
    return labelFromLabels;
  }

  const wrappingLabel = element.closest("label");
  const labelFromWrapper = readText(wrappingLabel?.textContent);
  if (labelFromWrapper) {
    return labelFromWrapper;
  }

  const ariaLabel = readText(element.getAttribute("aria-label"));
  if (ariaLabel) {
    return ariaLabel;
  }

  const labelledBy = queryTextByIds(document, element.getAttribute("aria-labelledby"));
  if (labelledBy.length > 0) {
    return labelledBy.join(" ");
  }

  const placeholder = readText((element as HTMLInputElement | HTMLTextAreaElement).placeholder);
  if (placeholder) {
    return placeholder;
  }

  return readText(element.getAttribute("name"))
    ?? readText(element.getAttribute("id"))
    ?? readText(element.getAttribute("data-label"))
    ?? "Untitled field";
}

function deriveSectionLabel(element: Element) {
  const fieldset = element.closest("fieldset");
  const legend = readText(fieldset?.querySelector("legend")?.textContent);
  if (legend) {
    return legend;
  }

  const region = element.closest("section, article, form, main, [role='group'], [role='region']");
  if (!region) {
    return null;
  }

  return readText(region.querySelector("h1, h2, h3, h4, legend")?.textContent);
}

function deriveNearbyText(element: Element, document: Document, label: string, section: string | null) {
  const helperTexts = queryTextByIds(document, element.getAttribute("aria-describedby"));
  const previous = readText(element.previousElementSibling?.textContent);
  const next = readText(element.nextElementSibling?.textContent);
  const helpBlock = readText(element.parentElement?.querySelector(".help, .hint, .description, small")?.textContent);

  return uniqueStrings([
    label,
    section,
    ...helperTexts,
    previous,
    next,
    helpBlock,
  ]).slice(0, 6);
}

function buildLocator(element: Element, document: Document): IrccFieldLocator {
  const id = readText(element.getAttribute("id"));
  if (id && document.querySelectorAll(`#${escapeCssValue(id)}`).length === 1) {
    return {
      selector: `#${escapeCssValue(id)}`,
      selectorType: "css",
    };
  }

  const name = readText(element.getAttribute("name"));
  const tagName = element.tagName.toLowerCase();
  if (name) {
    const type = readText(element.getAttribute("type"));
    const explicitValue = readText(element.getAttribute("value"));
    if ((type === "radio" || type === "checkbox") && explicitValue) {
      return {
        selector: `${tagName}[name="${escapeCssValue(name)}"][value="${escapeCssValue(explicitValue)}"]`,
        selectorType: "css",
      };
    }

    return {
      selector: `${tagName}[name="${escapeCssValue(name)}"]`,
      selectorType: "css",
    };
  }

  const segments: string[] = [];
  let current: Element | null = element;
  while (current && current !== document.body && segments.length < 6) {
    const activeElement: Element = current;
    const currentTag = activeElement.tagName.toLowerCase();
    const currentTagName = activeElement.tagName;
    const parentElement: Element | null = activeElement.parentElement;
    if (!parentElement) {
      segments.unshift(currentTag);
      break;
    }

    const siblings = Array.from(parentElement.children).filter(
      (child): child is Element => child instanceof Element && child.tagName === currentTagName,
    );
    const nth = Math.max(1, siblings.indexOf(activeElement) + 1);
    segments.unshift(`${currentTag}:nth-of-type(${nth})`);
    current = parentElement;
  }

  return {
    selector: segments.join(" > "),
    selectorType: "css",
  };
}

function readCurrentValue(element: Element, kind: IrccFieldKind) {
  if (kind === "radio") {
    const input = element as HTMLInputElement;
    return input.checked ? input.value : null;
  }

  if (kind === "checkbox") {
    return (element as HTMLInputElement).checked;
  }

  if (kind === "select") {
    const value = readText((element as HTMLSelectElement).value);
    return value ?? null;
  }

  return readText((element as HTMLInputElement | HTMLTextAreaElement).value) ?? null;
}

function computeBlankState(kind: IrccFieldKind, value: string | boolean | null) {
  if (kind === "checkbox") {
    return value !== true;
  }

  if (kind === "radio") {
    return !readText(typeof value === "string" ? value : null);
  }

  if (typeof value === "boolean") {
    return !value;
  }

  return !readText(value ?? null);
}

function collectSelectOptions(element: HTMLSelectElement): IrccFieldOption[] {
  return Array.from(element.options)
    .map((option) => ({
      value: option.value,
      text: readText(option.textContent) ?? option.value,
    }))
    .filter((option) => option.value.trim().length > 0 || option.text.trim().length > 0);
}

function classifyInputKind(input: HTMLInputElement): IrccFieldKind | null {
  const type = (input.type || "text").toLowerCase();
  if (["hidden", "submit", "button", "reset", "image", "file"].includes(type)) {
    return null;
  }
  if (type === "radio") return "radio";
  if (type === "checkbox") return "checkbox";
  return "text";
}

function buildRadioSnapshot(args: {
  document: Document;
  inputs: HTMLInputElement[];
  label: string;
  pageIndex: number;
}) : IrccPageFieldSnapshot {
  const checked = args.inputs.find((input) => input.checked) ?? null;
  const anchor = args.inputs[0]!;
  const section = deriveSectionLabel(anchor);
  const nearby = deriveNearbyText(anchor, args.document, args.label, section);
  const options = uniqueStrings(args.inputs.map((input) => {
    const optionLabel = deriveLabel(input, args.document);
    if (optionLabel && optionLabel !== args.label) {
      return optionLabel;
    }
    return input.value;
  })).map((text, index) => ({
    value: args.inputs[index]?.value ?? text,
    text,
  }));

  const fieldKey = readText(anchor.name)
    ?? readText(anchor.id)
    ?? `radio_${args.pageIndex + 1}`;
  return {
    fieldKey,
    label: args.label,
    normalizedLabel: normalizeExtensionText(args.label),
    kind: "radio",
    locator: buildLocator(checked ?? anchor, args.document),
    section,
    nearby,
    nearbyTextHash: buildNearbyTextHash(nearby),
    optionSignature: buildOptionSignature(options),
    maxLength: null,
    options,
    isRequired: args.inputs.some((input) => input.required || input.getAttribute("aria-required") === "true"),
    present: args.inputs.length > 0,
    isBlank: !checked,
    currentValue: checked?.value ?? null,
  };
}

function buildFieldSnapshot(args: {
  document: Document;
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
  kind: IrccFieldKind;
  pageIndex: number;
}) : IrccPageFieldSnapshot {
  const label = deriveLabel(args.element, args.document);
  const section = deriveSectionLabel(args.element);
  const nearby = deriveNearbyText(args.element, args.document, label, section);
  const options = args.kind === "select"
    ? collectSelectOptions(args.element as HTMLSelectElement)
    : [];
  const fieldKey = readText(args.element.getAttribute("name"))
    ?? readText(args.element.getAttribute("id"))
    ?? `${args.kind}_${args.pageIndex + 1}`;
  const currentValue = readCurrentValue(args.element, args.kind);
  const nearbyTextHash = buildNearbyTextHash(nearby);
  const optionSignature = buildOptionSignature(options);

  return {
    fieldKey,
    label,
    normalizedLabel: normalizeExtensionText(label),
    kind: args.kind,
    locator: buildLocator(args.element, args.document),
    section,
    nearby,
    nearbyTextHash,
    optionSignature,
    maxLength: (() => {
      const maxLength = (args.element as HTMLInputElement | HTMLTextAreaElement).maxLength;
      return Number.isFinite(maxLength) && maxLength > 0 ? maxLength : null;
    })(),
    options,
    isRequired: args.element.hasAttribute("required") || args.element.getAttribute("aria-required") === "true",
    present: true,
    isBlank: computeBlankState(args.kind, currentValue),
    currentValue,
  };
}

function collectPageFields(document: Document) {
  const snapshots: IrccPageFieldSnapshot[] = [];
  const radioGroups = new Set<string>();
  const candidates = Array.from(document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(
    'input, textarea, select',
  ));

  candidates.forEach((element, index) => {
    if (element instanceof HTMLInputElement) {
      const kind = classifyInputKind(element);
      if (!kind) {
        return;
      }

      if (kind === "radio") {
        const groupKey = readText(element.name) ?? readText(element.id) ?? `radio_${index}`;
        if (radioGroups.has(groupKey)) {
          return;
        }
        radioGroups.add(groupKey);
        const inputs = readText(element.name)
          ? Array.from(document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${escapeCssValue(element.name)}"]`))
          : [element];
        snapshots.push(buildRadioSnapshot({
          document,
          inputs,
          label: deriveLabel(element, document),
          pageIndex: index,
        }));
        return;
      }

      snapshots.push(buildFieldSnapshot({
        document,
        element,
        kind,
        pageIndex: index,
      }));
      return;
    }

    if (element instanceof HTMLSelectElement) {
      snapshots.push(buildFieldSnapshot({
        document,
        element,
        kind: "select",
        pageIndex: index,
      }));
      return;
    }

    snapshots.push(buildFieldSnapshot({
      document,
      element,
      kind: "text",
      pageIndex: index,
    }));
  });

  const deduped = new Map<string, IrccPageFieldSnapshot>();
  snapshots.forEach((snapshot) => {
    const fieldFingerprint = `${snapshot.fieldKey}::${buildFieldContextFingerprint({
      kind: snapshot.kind,
      nearbyTextHash: snapshot.nearbyTextHash,
      optionSignature: snapshot.optionSignature,
    })}`;
    if (!deduped.has(fieldFingerprint)) {
      deduped.set(fieldFingerprint, snapshot);
    }
  });

  return [...deduped.values()];
}

function collectHeadings(document: Document) {
  return uniqueStrings(
    Array.from(document.querySelectorAll("h1, h2, h3"))
      .map((heading) => heading.textContent ?? null),
  ).slice(0, 6);
}

function buildPageContentHash(args: {
  pageSignature: string;
  fields: readonly IrccPageFieldSnapshot[];
}) {
  return hashStableString([
    args.pageSignature,
    ...args.fields.map((field) => [
      field.fieldKey,
      field.normalizedLabel,
      field.kind,
      field.nearbyTextHash,
      field.optionSignature,
    ].join("|")),
  ].join("::"));
}

function dispatchInputEvents(element: HTMLElement) {
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  element.dispatchEvent(new Event("blur", { bubbles: true }));
}

function normalizeComparableValue(value: string | boolean | null) {
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  return (value ?? "").trim().toLowerCase();
}

function fillSelectField(select: HTMLSelectElement, suggestion: IrccResolvedFieldSuggestion) {
  const normalizedTarget = normalizeComparableValue(suggestion.value);
  if (!normalizedTarget) {
    return false;
  }

  const option = Array.from(select.options).find((entry) => (
    normalizeComparableValue(entry.value) === normalizedTarget
      || normalizeComparableValue(entry.textContent) === normalizedTarget
  ));
  if (!option) {
    return false;
  }

  select.value = option.value;
  dispatchInputEvents(select);
  return true;
}

function fillRadioField(document: Document, locator: IrccFieldLocator, suggestion: IrccResolvedFieldSuggestion) {
  const input = document.querySelector<HTMLInputElement>(locator.selector);
  if (input) {
    input.checked = true;
    dispatchInputEvents(input);
    return true;
  }

  const normalizedTarget = normalizeComparableValue(suggestion.value);
  const namedInputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  const match = namedInputs.find((entry) => (
    normalizeComparableValue(entry.value) === normalizedTarget
      && normalizeExtensionText(deriveLabel(entry, document)) === suggestion.normalizedLabel
  ));
  if (!match) {
    return false;
  }

  match.checked = true;
  dispatchInputEvents(match);
  return true;
}

function fillCheckboxField(input: HTMLInputElement, suggestion: IrccResolvedFieldSuggestion) {
  const normalizedTarget = normalizeComparableValue(suggestion.value);
  if (!normalizedTarget || ["false", "no", "0", ""].includes(normalizedTarget)) {
    return false;
  }

  input.checked = true;
  dispatchInputEvents(input);
  return true;
}

export function inspectIrccPage(document: Document, pageUrl: string): IrccPageInspectionResult {
  const headings = collectHeadings(document);
  const pageTitle = readText(document.title);
  const hostAllowed = isAllowedIrccPageUrl(pageUrl);
  const fields = hostAllowed ? collectPageFields(document) : [];
  const pageSignature = buildIrccPageSignature({
    pageUrl,
    pageTitle,
    headings,
  });

  return {
    pageUrl,
    pageTitle,
    pageSignature,
    pageContentHash: buildPageContentHash({
      pageSignature,
      fields,
    }),
    hostAllowed,
    headings,
    fields,
  };
}

export function fillIrccPage(args: {
  document: Document;
  pageUrl: string;
  suggestions: readonly IrccResolvedFieldSuggestion[];
}): IrccPageFillResult {
  const snapshot = inspectIrccPage(args.document, args.pageUrl);
  if (!snapshot.hostAllowed || snapshot.fields.length === 0) {
    return {
      supported: false,
      pageUrl: args.pageUrl,
      pageSignature: snapshot.pageSignature,
      attemptedCount: 0,
      filledCount: 0,
      skippedCount: 0,
      failedCount: 0,
      results: [],
    };
  }

  const fieldByKey = new Map(snapshot.fields.map((field) => [field.fieldKey, field] as const));
  const results: IrccFieldFillResult[] = [];

  args.suggestions.forEach((suggestion) => {
    if (
      (suggestion.status !== "fill_ready" && suggestion.status !== "suggest_only")
      || suggestion.value == null
      || (typeof suggestion.value === "string" && suggestion.value.trim().length === 0)
    ) {
      return;
    }

    const field = fieldByKey.get(suggestion.fieldKey);
    if (!field) {
      results.push({
        fieldKey: suggestion.fieldKey,
        status: "missing_target",
        message: "Target field was not found on the current page.",
      });
      return;
    }

    if (!field.isBlank) {
      results.push({
        fieldKey: suggestion.fieldKey,
        status: "skipped_populated",
        message: "Target field already contains a value.",
      });
      return;
    }

    try {
      let filled = false;
      if (field.kind === "radio") {
        filled = fillRadioField(args.document, suggestion.locator, suggestion);
      } else if (field.kind === "checkbox") {
        const input = args.document.querySelector<HTMLInputElement>(suggestion.locator.selector);
        filled = input ? fillCheckboxField(input, suggestion) : false;
      } else if (field.kind === "select") {
        const select = args.document.querySelector<HTMLSelectElement>(suggestion.locator.selector);
        filled = select ? fillSelectField(select, suggestion) : false;
      } else {
        const input = args.document.querySelector<HTMLInputElement | HTMLTextAreaElement>(suggestion.locator.selector);
        if (input && typeof suggestion.value === "string" && suggestion.value.trim().length > 0) {
          input.value = suggestion.value;
          dispatchInputEvents(input);
          filled = true;
        }
      }

      results.push({
        fieldKey: suggestion.fieldKey,
        status: filled ? "filled" : "unsupported_value",
        message: filled ? null : "No supported value mapping was found for this field.",
      });
    } catch (error) {
      results.push({
        fieldKey: suggestion.fieldKey,
        status: "failed",
        message: error instanceof Error ? error.message : "Unexpected fill error.",
      });
    }
  });

  return {
    supported: true,
    pageUrl: args.pageUrl,
    pageSignature: snapshot.pageSignature,
    attemptedCount: results.length,
    filledCount: results.filter((result) => result.status === "filled").length,
    skippedCount: results.filter((result) => result.status === "skipped_populated").length,
    failedCount: results.filter((result) => ["failed", "missing_target", "unsupported_value"].includes(result.status)).length,
    results,
  };
}

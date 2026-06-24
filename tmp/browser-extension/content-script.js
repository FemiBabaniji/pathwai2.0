// src/browser-extension/chrome-api.ts
function getChromeApi() {
  const chromeValue = globalThis.chrome;
  return chromeValue ? chromeValue : null;
}

// src/lib/immigration/browser-extension/registry.ts
var IRCC_ALLOWED_HOSTNAMES = [
  "onlineservices-servicesenligne.cic.gc.ca",
  "ircc.canada.ca",
  "www.canada.ca"
];
var LOCAL_BROWSER_EXTENSION_TEST_HOSTNAMES = [
  "localhost",
  "127.0.0.1",
  "[::1]",
  "lvh.me"
];
function normalizeWhitespace(value) {
  return value.replace(/\s+/g, " ").trim();
}
function normalizeExtensionText(value) {
  if (!value) {
    return "";
  }
  return normalizeWhitespace(value).toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
function hashStableString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `h${(hash >>> 0).toString(16).padStart(8, "0")}`;
}
function buildNearbyTextHash(nearby) {
  return hashStableString(
    nearby.map((entry) => normalizeExtensionText(entry)).filter(Boolean).join(" | ")
  );
}
function buildOptionSignature(options) {
  return hashStableString(
    options.map((option) => `${normalizeExtensionText(option.text)}=${normalizeExtensionText(option.value)}`).join("|")
  );
}
function buildFieldContextFingerprint(args) {
  return `${args.kind}::${args.nearbyTextHash}::${args.optionSignature}`;
}
function isAllowedIrccPageUrl(pageUrl) {
  try {
    const parsed = new URL(pageUrl);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    if (LOCAL_BROWSER_EXTENSION_TEST_HOSTNAMES.includes(hostname) || hostname.endsWith(".lvh.me")) {
      return true;
    }
    return IRCC_ALLOWED_HOSTNAMES.some((entry) => hostname === entry || hostname.endsWith(`.${entry}`));
  } catch {
    return false;
  }
}
function buildIrccPageSignature(args) {
  try {
    const parsed = new URL(args.pageUrl);
    const headingKey = hashStableString(
      (args.headings ?? []).slice(0, 4).map((entry) => normalizeExtensionText(entry)).filter(Boolean).join(" | ")
    );
    const titleKey = hashStableString(normalizeExtensionText(args.pageTitle));
    const normalizedPath = normalizeWhitespace(`${parsed.hostname}${parsed.pathname}`.toLowerCase());
    return `${normalizedPath}::${titleKey}::${headingKey}`;
  } catch {
    return hashStableString(`${normalizeExtensionText(args.pageTitle)}::${(args.headings ?? []).join("|")}`);
  }
}

// src/browser-extension/content-script-core.ts
function escapeCssValue(value) {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(value);
  }
  return value.replace(/(["\\#.;:[\](){}>+~*^$|= ])/g, "\\$1");
}
function readText(value) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
function uniqueStrings(values) {
  const seen = /* @__PURE__ */ new Set();
  const output = [];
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
function queryTextByIds(document2, idRefs) {
  if (!idRefs) {
    return [];
  }
  return idRefs.split(/\s+/g).map((id) => document2.getElementById(id)?.textContent ?? null).filter((value) => typeof value === "string" && value.trim().length > 0).map((value) => value.trim());
}
function deriveLabel(element, document2) {
  const labelled = element;
  const labelFromLabels = Array.from(labelled.labels ?? []).map((label) => readText(label.textContent)).find(Boolean);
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
  const labelledBy = queryTextByIds(document2, element.getAttribute("aria-labelledby"));
  if (labelledBy.length > 0) {
    return labelledBy.join(" ");
  }
  const placeholder = readText(element.placeholder);
  if (placeholder) {
    return placeholder;
  }
  return readText(element.getAttribute("name")) ?? readText(element.getAttribute("id")) ?? readText(element.getAttribute("data-label")) ?? "Untitled field";
}
function deriveSectionLabel(element) {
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
function deriveNearbyText(element, document2, label, section) {
  const helperTexts = queryTextByIds(document2, element.getAttribute("aria-describedby"));
  const previous = readText(element.previousElementSibling?.textContent);
  const next = readText(element.nextElementSibling?.textContent);
  const helpBlock = readText(element.parentElement?.querySelector(".help, .hint, .description, small")?.textContent);
  return uniqueStrings([
    label,
    section,
    ...helperTexts,
    previous,
    next,
    helpBlock
  ]).slice(0, 6);
}
function buildLocator(element, document2) {
  const id = readText(element.getAttribute("id"));
  if (id && document2.querySelectorAll(`#${escapeCssValue(id)}`).length === 1) {
    return {
      selector: `#${escapeCssValue(id)}`,
      selectorType: "css"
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
        selectorType: "css"
      };
    }
    return {
      selector: `${tagName}[name="${escapeCssValue(name)}"]`,
      selectorType: "css"
    };
  }
  const segments = [];
  let current = element;
  while (current && current !== document2.body && segments.length < 6) {
    const currentTag = current.tagName.toLowerCase();
    const parent = current.parentElement;
    if (!parent) {
      segments.unshift(currentTag);
      break;
    }
    const siblings = Array.from(parent.children).filter((child) => child.tagName === current.tagName);
    const nth = Math.max(1, siblings.indexOf(current) + 1);
    segments.unshift(`${currentTag}:nth-of-type(${nth})`);
    current = parent;
  }
  return {
    selector: segments.join(" > "),
    selectorType: "css"
  };
}
function readCurrentValue(element, kind) {
  if (kind === "radio") {
    const input = element;
    return input.checked ? input.value : null;
  }
  if (kind === "checkbox") {
    return element.checked;
  }
  if (kind === "select") {
    const value = readText(element.value);
    return value ?? null;
  }
  return readText(element.value) ?? null;
}
function computeBlankState(kind, value) {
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
function collectSelectOptions(element) {
  return Array.from(element.options).map((option) => ({
    value: option.value,
    text: readText(option.textContent) ?? option.value
  })).filter((option) => option.value.trim().length > 0 || option.text.trim().length > 0);
}
function classifyInputKind(input) {
  const type = (input.type || "text").toLowerCase();
  if (["hidden", "submit", "button", "reset", "image", "file"].includes(type)) {
    return null;
  }
  if (type === "radio") return "radio";
  if (type === "checkbox") return "checkbox";
  return "text";
}
function buildRadioSnapshot(args) {
  const checked = args.inputs.find((input) => input.checked) ?? null;
  const anchor = args.inputs[0];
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
    text
  }));
  const fieldKey = readText(anchor.name) ?? readText(anchor.id) ?? `radio_${args.pageIndex + 1}`;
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
    currentValue: checked?.value ?? null
  };
}
function buildFieldSnapshot(args) {
  const label = deriveLabel(args.element, args.document);
  const section = deriveSectionLabel(args.element);
  const nearby = deriveNearbyText(args.element, args.document, label, section);
  const options = args.kind === "select" ? collectSelectOptions(args.element) : [];
  const fieldKey = readText(args.element.getAttribute("name")) ?? readText(args.element.getAttribute("id")) ?? `${args.kind}_${args.pageIndex + 1}`;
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
      const maxLength = args.element.maxLength;
      return Number.isFinite(maxLength) && maxLength > 0 ? maxLength : null;
    })(),
    options,
    isRequired: args.element.hasAttribute("required") || args.element.getAttribute("aria-required") === "true",
    present: true,
    isBlank: computeBlankState(args.kind, currentValue),
    currentValue
  };
}
function collectPageFields(document2) {
  const snapshots = [];
  const radioGroups = /* @__PURE__ */ new Set();
  const candidates = Array.from(document2.querySelectorAll(
    "input, textarea, select"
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
        const inputs = readText(element.name) ? Array.from(document2.querySelectorAll(`input[type="radio"][name="${escapeCssValue(element.name)}"]`)) : [element];
        snapshots.push(buildRadioSnapshot({
          document: document2,
          inputs,
          label: deriveLabel(element, document2),
          pageIndex: index
        }));
        return;
      }
      snapshots.push(buildFieldSnapshot({
        document: document2,
        element,
        kind,
        pageIndex: index
      }));
      return;
    }
    if (element instanceof HTMLSelectElement) {
      snapshots.push(buildFieldSnapshot({
        document: document2,
        element,
        kind: "select",
        pageIndex: index
      }));
      return;
    }
    snapshots.push(buildFieldSnapshot({
      document: document2,
      element,
      kind: "text",
      pageIndex: index
    }));
  });
  const deduped = /* @__PURE__ */ new Map();
  snapshots.forEach((snapshot) => {
    const fieldFingerprint = `${snapshot.fieldKey}::${buildFieldContextFingerprint({
      kind: snapshot.kind,
      nearbyTextHash: snapshot.nearbyTextHash,
      optionSignature: snapshot.optionSignature
    })}`;
    if (!deduped.has(fieldFingerprint)) {
      deduped.set(fieldFingerprint, snapshot);
    }
  });
  return [...deduped.values()];
}
function collectHeadings(document2) {
  return uniqueStrings(
    Array.from(document2.querySelectorAll("h1, h2, h3")).map((heading) => heading.textContent ?? null)
  ).slice(0, 6);
}
function buildPageContentHash(args) {
  return hashStableString([
    args.pageSignature,
    ...args.fields.map((field) => [
      field.fieldKey,
      field.normalizedLabel,
      field.kind,
      field.nearbyTextHash,
      field.optionSignature
    ].join("|"))
  ].join("::"));
}
function dispatchInputEvents(element) {
  element.dispatchEvent(new Event("input", { bubbles: true }));
  element.dispatchEvent(new Event("change", { bubbles: true }));
  element.dispatchEvent(new Event("blur", { bubbles: true }));
}
function normalizeComparableValue(value) {
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }
  return (value ?? "").trim().toLowerCase();
}
function fillSelectField(select, suggestion) {
  const normalizedTarget = normalizeComparableValue(suggestion.value);
  if (!normalizedTarget) {
    return false;
  }
  const option = Array.from(select.options).find((entry) => normalizeComparableValue(entry.value) === normalizedTarget || normalizeComparableValue(entry.textContent) === normalizedTarget);
  if (!option) {
    return false;
  }
  select.value = option.value;
  dispatchInputEvents(select);
  return true;
}
function fillRadioField(document2, locator, suggestion) {
  const input = document2.querySelector(locator.selector);
  if (input) {
    input.checked = true;
    dispatchInputEvents(input);
    return true;
  }
  const normalizedTarget = normalizeComparableValue(suggestion.value);
  const namedInputs = Array.from(document2.querySelectorAll('input[type="radio"]'));
  const match = namedInputs.find((entry) => normalizeComparableValue(entry.value) === normalizedTarget && normalizeExtensionText(deriveLabel(entry, document2)) === suggestion.normalizedLabel);
  if (!match) {
    return false;
  }
  match.checked = true;
  dispatchInputEvents(match);
  return true;
}
function fillCheckboxField(input, suggestion) {
  const normalizedTarget = normalizeComparableValue(suggestion.value);
  if (!normalizedTarget || ["false", "no", "0", ""].includes(normalizedTarget)) {
    return false;
  }
  input.checked = true;
  dispatchInputEvents(input);
  return true;
}
function inspectIrccPage(document2, pageUrl) {
  const headings = collectHeadings(document2);
  const pageTitle = readText(document2.title);
  const hostAllowed = isAllowedIrccPageUrl(pageUrl);
  const fields = hostAllowed ? collectPageFields(document2) : [];
  const pageSignature = buildIrccPageSignature({
    pageUrl,
    pageTitle,
    headings
  });
  return {
    pageUrl,
    pageTitle,
    pageSignature,
    pageContentHash: buildPageContentHash({
      pageSignature,
      fields
    }),
    hostAllowed,
    headings,
    fields
  };
}
function fillIrccPage(args) {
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
      results: []
    };
  }
  const fieldByKey = new Map(snapshot.fields.map((field) => [field.fieldKey, field]));
  const results = [];
  args.suggestions.forEach((suggestion) => {
    if (suggestion.status !== "fill_ready" && suggestion.status !== "suggest_only" || suggestion.value == null || typeof suggestion.value === "string" && suggestion.value.trim().length === 0) {
      return;
    }
    const field = fieldByKey.get(suggestion.fieldKey);
    if (!field) {
      results.push({
        fieldKey: suggestion.fieldKey,
        status: "missing_target",
        message: "Target field was not found on the current page."
      });
      return;
    }
    if (!field.isBlank) {
      results.push({
        fieldKey: suggestion.fieldKey,
        status: "skipped_populated",
        message: "Target field already contains a value."
      });
      return;
    }
    try {
      let filled = false;
      if (field.kind === "radio") {
        filled = fillRadioField(args.document, suggestion.locator, suggestion);
      } else if (field.kind === "checkbox") {
        const input = args.document.querySelector(suggestion.locator.selector);
        filled = input ? fillCheckboxField(input, suggestion) : false;
      } else if (field.kind === "select") {
        const select = args.document.querySelector(suggestion.locator.selector);
        filled = select ? fillSelectField(select, suggestion) : false;
      } else {
        const input = args.document.querySelector(suggestion.locator.selector);
        if (input && typeof suggestion.value === "string" && suggestion.value.trim().length > 0) {
          input.value = suggestion.value;
          dispatchInputEvents(input);
          filled = true;
        }
      }
      results.push({
        fieldKey: suggestion.fieldKey,
        status: filled ? "filled" : "unsupported_value",
        message: filled ? null : "No supported value mapping was found for this field."
      });
    } catch (error) {
      results.push({
        fieldKey: suggestion.fieldKey,
        status: "failed",
        message: error instanceof Error ? error.message : "Unexpected fill error."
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
    results
  };
}

// src/browser-extension/content-script.ts
var chromeApi = getChromeApi();
var contentScriptScope = globalThis;
if (!contentScriptScope.__coarrayIrccAutofillContentScriptAttached && chromeApi?.runtime?.onMessage) {
  contentScriptScope.__coarrayIrccAutofillContentScriptAttached = true;
  chromeApi.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "ircc.inspect-page") {
      sendResponse(inspectIrccPage(document, window.location.href));
      return;
    }
    if (message?.type === "ircc.fill-page") {
      sendResponse(fillIrccPage({
        document,
        pageUrl: window.location.href,
        suggestions: message.suggestions
      }));
    }
  });
}

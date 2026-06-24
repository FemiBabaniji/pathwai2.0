import type {
  PortalBlockRuntimeLanguageAst,
  PortalBlockRuntimeSubblock,
} from "./block-runtime-language";

export function serializePortalBlockRuntimeLanguage(ast: PortalBlockRuntimeLanguageAst) {
  return [
    `widget.${ast.widget} {`,
    `  input ${ast.input};`,
    `  data_bank ${ast.data_bank};`,
    `  projection_runtime ${ast.projection_runtime};`,
    `  render ${ast.render}.${ast.render_surfaces.join(` + ${ast.render}.`)};`,
    ...ast.subblocks.map((subblock) => (
      `  subblock.${subblock.id} parent ${subblock.parent} path ${subblock.path} input ${subblock.input} render ${subblock.render} token_root ${subblock.token_root} cardinality ${subblock.cardinality};`
    )),
    `  action ${ast.action};`,
    `  canon_bank ${ast.canon_bank};`,
    "}",
  ].join("\n");
}

export function parsePortalBlockRuntimeLanguage(dsl: string): PortalBlockRuntimeLanguageAst {
  const normalized = dsl.replace(/\r\n/g, "\n").trim();
  const widget = normalized.match(/^widget\.([A-Za-z0-9_.-]+)\s*\{/m)?.[1];
  const input = readStatement(normalized, "input");
  const dataBank = readStatement(normalized, "data_bank");
  const projectionRuntime = readStatement(normalized, "projection_runtime");
  const renderStatement = readStatement(normalized, "render");
  const subblocks = readSubblockStatements(normalized);
  const action = readStatement(normalized, "action");
  const canonBank = readStatement(normalized, "canon_bank");
  const render = renderStatement.match(
    /^(render\.[A-Za-z0-9_.-]+)\.compact\s*\+\s*\1\.sidebar\s*\+\s*\1\.workspace$/,
  )?.[1];

  if (!widget || !render || !normalized.endsWith("}")) {
    throw new Error("Portal block runtime language must declare widget, render.compact, render.sidebar, and render.workspace.");
  }

  return {
    action,
    canon_bank: canonBank,
    data_bank: dataBank,
    input,
    projection_runtime: projectionRuntime,
    render,
    render_surfaces: ["compact", "sidebar", "workspace"],
    subblocks,
    widget,
  };
}

function readStatement(source: string, keyword: string) {
  const match = source.match(new RegExp(`^\\s*${keyword}\\s+([^;]+);`, "m"));
  if (!match?.[1]) throw new Error(`Portal block runtime language missing ${keyword}.`);
  return match[1].trim();
}

function readSubblockStatements(source: string): PortalBlockRuntimeSubblock[] {
  return [...source.matchAll(/^\s*subblock\.([A-Za-z0-9_.-]+)\s+parent\s+([^ ]+)\s+path\s+([^ ]+)\s+input\s+([^ ]+)\s+render\s+([^ ]+)\s+token_root\s+([^ ]+)\s+cardinality\s+(one|many);/gm)]
    .map((match) => ({
      cardinality: match[7] as PortalBlockRuntimeSubblock["cardinality"],
      id: match[1] ?? "",
      input: match[4] ?? "",
      parent: match[2] ?? "",
      path: match[3] ?? "",
      render: match[5] ?? "",
      token_root: match[6] ?? "",
    }));
}

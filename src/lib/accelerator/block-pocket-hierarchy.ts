import type {
  AcceleratorBlockPocket,
  AcceleratorBlockPocketIndex,
  AcceleratorBlockPocketLevel,
} from "./block-pocket-index";

export const ACCELERATOR_BLOCK_POCKET_LEVELS: readonly AcceleratorBlockPocketLevel[] = [
  "community",
  "portal",
  "widget",
  "stream",
  "block",
];

export const ACCELERATOR_BLOCK_POCKET_PARENT_LEVEL = {
  community: null,
  portal: "community",
  widget: "portal",
  stream: "widget",
  block: "stream",
} satisfies Record<AcceleratorBlockPocketLevel, AcceleratorBlockPocketLevel | null>;

export type AcceleratorBlockPocketHierarchyIssue = {
  kind: "duplicate_pocket" | "missing_parent" | "wrong_parent_level" | "unexpected_parent" | "path_mismatch";
  pocketId: string;
  level: AcceleratorBlockPocketLevel;
  parentPocketId: string | null;
  expectedParentLevel: AcceleratorBlockPocketLevel | null;
  actualParentLevel?: AcceleratorBlockPocketLevel | null;
  actualPath?: string[];
  expectedPath?: string[];
};

export type AcceleratorBlockPocketHierarchyAudit = {
  valid: boolean;
  byLevel: Record<AcceleratorBlockPocketLevel, number>;
  issues: AcceleratorBlockPocketHierarchyIssue[];
  missingTime: string[];
};

function unique(values: readonly string[]) {
  return [...new Set(values.filter(Boolean))];
}

function samePath(left: readonly string[], right: readonly string[]) {
  return left.length === right.length && left.every((part, index) => part === right[index]);
}

function lineagePath(
  pocket: AcceleratorBlockPocket,
  byId: ReadonlyMap<string, AcceleratorBlockPocket>,
  seen = new Set<string>(),
): string[] {
  if (seen.has(pocket.pocketId)) return [pocket.label];
  seen.add(pocket.pocketId);
  const parent = pocket.parentPocketId ? byId.get(pocket.parentPocketId) : null;
  return parent ? [...lineagePath(parent, byId, seen), pocket.label] : [pocket.label];
}

function mergePocket(left: AcceleratorBlockPocket, right: AcceleratorBlockPocket): AcceleratorBlockPocket {
  const occurredAt = left.occurredAt ?? right.occurredAt;
  return {
    ...left,
    occurredAt,
    timeLabel: occurredAt ? left.timeLabel !== "time unknown" ? left.timeLabel : right.timeLabel : left.timeLabel,
    summary: left.summary || right.summary,
    searchText: unique([left.searchText, right.searchText]).join(" ").toLowerCase(),
    tags: unique([...left.tags, ...right.tags]),
    refs: { ...right.refs, ...left.refs },
  };
}

export function normalizeAcceleratorBlockPockets(pockets: readonly AcceleratorBlockPocket[]) {
  const map = new Map<string, AcceleratorBlockPocket>();
  for (const pocket of pockets) {
    const current = map.get(pocket.pocketId);
    map.set(pocket.pocketId, current ? mergePocket(current, pocket) : pocket);
  }
  return [...map.values()];
}

export function composeAcceleratorBlockPocketIndex(
  index: AcceleratorBlockPocketIndex,
  extraPockets: readonly AcceleratorBlockPocket[],
): AcceleratorBlockPocketIndex {
  return sealAcceleratorBlockPocketIndex({
    ...index,
    pockets: [...index.pockets, ...extraPockets],
  });
}

export function scaffoldAcceleratorBlockPocketIndex(index: AcceleratorBlockPocketIndex): AcceleratorBlockPocketIndex {
  const pockets = normalizeAcceleratorBlockPockets(index.pockets);
  const byId = new Map(pockets.map((pocket) => [pocket.pocketId, pocket]));
  return {
    ...index,
    pockets: pockets.map((pocket) => {
      const path = lineagePath(pocket, byId);
      return {
        ...pocket,
        path,
        searchText: unique([pocket.searchText, ...path]).join(" ").toLowerCase(),
      };
    }),
  };
}

export function auditAcceleratorBlockPocketHierarchy(
  index: AcceleratorBlockPocketIndex,
): AcceleratorBlockPocketHierarchyAudit {
  const byLevel = ACCELERATOR_BLOCK_POCKET_LEVELS.reduce((counts, level) => {
    counts[level] = 0;
    return counts;
  }, {} as Record<AcceleratorBlockPocketLevel, number>);
  const issues: AcceleratorBlockPocketHierarchyIssue[] = [];
  const byId = new Map<string, AcceleratorBlockPocket>();
  const duplicateIds = new Set<string>();

  for (const pocket of index.pockets) {
    byLevel[pocket.level] += 1;
    if (byId.has(pocket.pocketId)) duplicateIds.add(pocket.pocketId);
    byId.set(pocket.pocketId, pocket);
  }

  for (const pocketId of duplicateIds) {
    const pocket = byId.get(pocketId);
    if (!pocket) continue;
    issues.push({
      kind: "duplicate_pocket",
      pocketId,
      level: pocket.level,
      parentPocketId: pocket.parentPocketId,
      expectedParentLevel: ACCELERATOR_BLOCK_POCKET_PARENT_LEVEL[pocket.level],
    });
  }

  for (const pocket of index.pockets) {
    const expectedParentLevel = ACCELERATOR_BLOCK_POCKET_PARENT_LEVEL[pocket.level];
    if (!expectedParentLevel) {
      if (pocket.parentPocketId) {
        issues.push({ kind: "unexpected_parent", pocketId: pocket.pocketId, level: pocket.level, parentPocketId: pocket.parentPocketId, expectedParentLevel });
      }
      continue;
    }

    const parent = pocket.parentPocketId ? byId.get(pocket.parentPocketId) : null;
    if (!parent) {
      issues.push({ kind: "missing_parent", pocketId: pocket.pocketId, level: pocket.level, parentPocketId: pocket.parentPocketId, expectedParentLevel });
      continue;
    }
    if (parent.level !== expectedParentLevel) {
      issues.push({
        kind: "wrong_parent_level",
        pocketId: pocket.pocketId,
        level: pocket.level,
        parentPocketId: pocket.parentPocketId,
        expectedParentLevel,
        actualParentLevel: parent.level,
      });
    }

    const expectedPath = lineagePath(pocket, byId);
    if (!samePath(pocket.path, expectedPath)) {
      issues.push({
        kind: "path_mismatch",
        pocketId: pocket.pocketId,
        level: pocket.level,
        parentPocketId: pocket.parentPocketId,
        expectedParentLevel,
        actualPath: pocket.path,
        expectedPath,
      });
    }
  }

  return {
    valid: issues.length === 0,
    byLevel,
    issues,
    missingTime: index.pockets
      .filter((pocket) => pocket.level !== "community" && pocket.level !== "portal" && !pocket.occurredAt)
      .map((pocket) => pocket.pocketId),
  };
}

export class AcceleratorBlockPocketHierarchyError extends Error {
  readonly audit: AcceleratorBlockPocketHierarchyAudit;

  constructor(audit: AcceleratorBlockPocketHierarchyAudit) {
    super(`Invalid accelerator block-pocket hierarchy: ${audit.issues.length} issue(s).`);
    this.name = "AcceleratorBlockPocketHierarchyError";
    this.audit = audit;
  }
}

export function sealAcceleratorBlockPocketIndex(index: AcceleratorBlockPocketIndex): AcceleratorBlockPocketIndex {
  const scaffolded = scaffoldAcceleratorBlockPocketIndex(index);
  const audit = auditAcceleratorBlockPocketHierarchy(scaffolded);
  if (!audit.valid) throw new AcceleratorBlockPocketHierarchyError(audit);
  return scaffolded;
}

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { SolutionsHtmlWalkthrough } from "@/components/dashboard/accelerator/solutions-builder/html-walkthrough/SolutionsHtmlWalkthrough";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const RAW_HTML_PATH = join(
  process.cwd(),
  "docs",
  "ACCELERATOR_SOLUTIONS_BUILDER_INCOMING_WALKTHROUGH_RAW.html",
);

function extractBetween(source: string, start: string, end: string) {
  const startIndex = source.indexOf(start);
  const endIndex = source.indexOf(end);

  if (startIndex === -1 || endIndex === -1 || endIndex <= startIndex) {
    throw new Error(`Could not extract ${start} ... ${end} from Solutions walkthrough HTML.`);
  }

  return source.slice(startIndex + start.length, endIndex);
}

function readSolutionsWalkthroughStyle() {
  const source = readFileSync(RAW_HTML_PATH, "utf8");

  return extractBetween(source, "<style>", "</style>");
}

export default function DynamicPortalBuilderDevPage() {
  const style = readSolutionsWalkthroughStyle();

  return <SolutionsHtmlWalkthrough style={style} />;
}

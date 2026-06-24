import fs from "node:fs";
import path from "node:path";
import {
  PUBLIC_RUNTIME_ARCHITECTURE_DOC_PATH,
  PUBLIC_RUNTIME_ARCHITECTURE_TRACKED_FILES,
} from "@/lib/public-runtime/architecture-doc";
import {
  renderPublicRuntimeArchitectureFingerprint,
  renderPublicRuntimeArchitectureMarkdown,
} from "@/lib/public-runtime/architecture-markdown";

function main() {
  const fileContents = Object.fromEntries(
    PUBLIC_RUNTIME_ARCHITECTURE_TRACKED_FILES.map((file) => [
      file,
      fs.readFileSync(path.join(process.cwd(), file), "utf8"),
    ]),
  );
  const fingerprint = renderPublicRuntimeArchitectureFingerprint(fileContents);
  const markdown = renderPublicRuntimeArchitectureMarkdown(fingerprint);
  fs.writeFileSync(path.join(process.cwd(), PUBLIC_RUNTIME_ARCHITECTURE_DOC_PATH), markdown, "utf8");
}

main();


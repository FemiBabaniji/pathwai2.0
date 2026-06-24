import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

describe("ai lint rule", () => {
  it("flags direct sdk imports outside the centralized ai client", async () => {
    const eslint = new ESLint({ cwd: process.cwd() });
    const [result] = await eslint.lintText(
      'import OpenAI from "openai";\nexport const client = new OpenAI();\n',
      {
        filePath: path.join(process.cwd(), "src/lib/example-ai-usage.ts"),
      },
    );

    expect(result.errorCount).toBeGreaterThan(0);
    expect(result.messages.some((message) => (
      message.ruleId === "no-restricted-imports"
      && message.message.includes("@/lib/ai/client")
    ))).toBe(true);
  });
});

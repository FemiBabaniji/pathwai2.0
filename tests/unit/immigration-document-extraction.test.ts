import { describe, expect, it } from "vitest";
import type { ResolvedContextSource } from "@/lib/immigration/portfolio/resolve-context-source";
import {
  analyzeImmigrationWorkspaceDocument,
  normalizeImmigrationWorkspaceDocumentClassification,
} from "@/lib/immigration/workspace/document-extraction";

function buildResolvedContext(
  patch: Partial<ResolvedContextSource> & Pick<ResolvedContextSource, "fileRef" | "kind" | "extractedText">,
): ResolvedContextSource {
  return {
    contentType: patch.contentType ?? "application/pdf",
    title: patch.title ?? "document.pdf",
    ...patch,
  };
}

function canonicalValueFor(analysis: Awaited<ReturnType<typeof analyzeImmigrationWorkspaceDocument>>, canonicalPath: string) {
  const canonicalAnswers = Array.isArray(analysis.derivedFields.canonicalAnswers)
    ? analysis.derivedFields.canonicalAnswers
    : [];
  const match = canonicalAnswers.find((entry) => (
    entry
    && typeof entry === "object"
    && "canonicalPath" in entry
    && (entry as { canonicalPath?: string }).canonicalPath === canonicalPath
  )) as { value?: unknown } | undefined;
  return match?.value ?? null;
}

describe("immigration document extraction", () => {
  it("normalizes legacy proof-of-funds classification aliases", () => {
    expect(normalizeImmigrationWorkspaceDocumentClassification("proof_of_funds")).toBe("financial_proof");
    expect(normalizeImmigrationWorkspaceDocumentClassification("bank_statement")).toBe("financial_proof");
  });

  it("extracts passport-derived canonical answers from labeled text", async () => {
    const analysis = await analyzeImmigrationWorkspaceDocument({
      fileName: "passport.pdf",
      mimeType: "application/pdf",
      classificationHint: "passport",
      resolvedContext: buildResolvedContext({
        fileRef: "https://example.com/passport.pdf",
        kind: "pdf",
        extractedText: [
          "Passport",
          "Surname: SHARMA",
          "Given Names: PRIYA",
          "Passport Number: M8765432",
          "Date of Birth: 14 Jun 1991",
          "Date of Expiry: 22 Aug 2031",
          "Nationality: IND",
          "Country of Birth: India",
          "Issuing Country: IND",
        ].join("\n"),
      }),
    });

    expect(analysis.classification).toBe("passport");
    expect(analysis.extractionMethod).toBe("pdf_text");
    expect(analysis.issuingCountry).toBe("India");
    expect(analysis.expiresAt).toBe("2031-08-22");
    expect(analysis.canonicalAnswerCount).toBeGreaterThanOrEqual(5);
    expect(canonicalValueFor(analysis, "client.full_name")).toBe("Priya Sharma");
    expect(canonicalValueFor(analysis, "client.dob")).toBe("1991-06-14");
    expect(canonicalValueFor(analysis, "client.passport_number")).toBe("M8765432");
    expect(canonicalValueFor(analysis, "client.passport_expiry")).toBe("2031-08-22");
    expect(canonicalValueFor(analysis, "client.country_of_citizenship")).toBe("India");
    expect(canonicalValueFor(analysis, "client.country_of_birth")).toBe("India");
  });

  it("maps proof-of-funds uploads into financial canonical answers", async () => {
    const analysis = await analyzeImmigrationWorkspaceDocument({
      fileName: "proof-of-funds.pdf",
      mimeType: "application/pdf",
      classificationHint: "proof_of_funds",
      resolvedContext: buildResolvedContext({
        fileRef: "https://example.com/proof-of-funds.pdf",
        kind: "pdf",
        extractedText: [
          "Official Bank Statement",
          "Financial Institution: Royal Bank of Canada",
          "Available Balance: CAD 24,523.66",
          "Statement Date: 2026-04-30",
        ].join("\n"),
      }),
    });

    expect(analysis.classification).toBe("financial_proof");
    expect(analysis.issuedAt).toBe("2026-04-30");
    expect(canonicalValueFor(analysis, "client.bank_name")).toBe("Royal Bank of Canada");
    expect(canonicalValueFor(analysis, "client.account_balance_cad")).toBe("24523.66");
    expect(canonicalValueFor(analysis, "client.statement_date")).toBe("2026-04-30");
  });

  it("preserves an explicit supporting-document classification for resume-style uploads", async () => {
    const analysis = await analyzeImmigrationWorkspaceDocument({
      fileName: "amara-okafor-resume.pdf",
      mimeType: "application/pdf",
      classificationHint: "supporting_document",
      resolvedContext: buildResolvedContext({
        fileRef: "https://example.com/amara-okafor-resume.pdf",
        kind: "pdf",
        extractedText: [
          "Amara Okafor",
          "Resume",
          "Lagos, Nigeria",
          "Senior Product Manager",
          "Work Experience",
          "2022-Present: Helios Mobility",
        ].join("\n"),
      }),
    });

    expect(analysis.classification).toBe("supporting_document");
    expect(analysis.classificationHint).toBe("supporting_document");
    expect(analysis.canonicalAnswerCount).toBe(0);
  });
});

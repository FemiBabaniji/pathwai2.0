import { getOpenAiClient } from "@/lib/ai/client";

export const DEFAULT_OPENAI_EMBEDDING_MODEL = "text-embedding-3-small";

const OPENAI_EMBEDDING_MODEL_DIMENSIONS: Record<string, number> = {
  "text-embedding-3-small": 1536,
  "text-embedding-3-large": 3072,
  "text-embedding-ada-002": 1536,
};

export function resolveOpenAiEmbeddingModel(model?: string | null) {
  return model?.trim() || process.env.OPENAI_EMBEDDING_MODEL || DEFAULT_OPENAI_EMBEDDING_MODEL;
}

export function resolveOpenAiEmbeddingDimension(model?: string | null) {
  const resolvedModel = resolveOpenAiEmbeddingModel(model);
  return OPENAI_EMBEDDING_MODEL_DIMENSIONS[resolvedModel] ?? null;
}

export async function generateTextEmbedding(args: {
  input: string;
  model?: string | null;
}) {
  const client = getOpenAiClient();
  if (!client) {
    throw new Error("OpenAI API key is not configured.");
  }

  const model = resolveOpenAiEmbeddingModel(args.model);
  const response = await client.embeddings.create({
    model,
    input: args.input,
  });

  const embedding = response.data[0]?.embedding;
  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error("Embedding generation returned no vector.");
  }

  return embedding;
}

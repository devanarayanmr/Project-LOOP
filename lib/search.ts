import { db } from "@/lib/db";

let extractor: any = null;

// Initialize HuggingFace pipeline lazily
export async function getExtractor() {
  if (!extractor) {
    try {
      const { env, pipeline } = await import("@xenova/transformers");
      // Disable local models download requirement, load from HF CDN
      env.allowLocalModels = false;
      extractor = await pipeline("feature-extraction", "Xenova/all-MiniLM-L6-v2");
    } catch (err) {
      console.error("Failed to load Xenova transformers pipeline:", err);
      return null;
    }
  }
  return extractor;
}

// Generate 384-dimensional vector embedding
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const pipe = await getExtractor();
    if (!pipe) {
      throw new Error("Extractor is null");
    }
    const output = await pipe(text, { pooling: "mean", normalize: true });
    return Array.from(output.data);
  } catch (err) {
    console.warn("Could not generate text embedding. Returning zero vector fallback.", err);
    return new Array(384).fill(0); // 384 dimensions matching all-MiniLM-L6-v2
  }
}

// Save or Update embedding inside PostgreSQL
export async function saveFeedbackEmbedding(feedbackId: string, content: string): Promise<void> {
  try {
    const vector = await generateEmbedding(content);
    const vectorStr = `[${vector.join(",")}]`;
    const id = `emb_${Math.random().toString(36).substring(2, 9)}`;

    // Raw SQL insert utilizing pgvector cast
    await db.$executeRawUnsafe(
      `INSERT INTO "Embedding" (id, "feedbackId", vector)
       VALUES ($1, $2, $3::vector)
       ON CONFLICT ("feedbackId")
       DO UPDATE SET vector = $3::vector`,
      id,
      feedbackId,
      vectorStr
    );
  } catch (err) {
    console.warn("Could not save feedback embedding. Ensure pgvector extension is enabled.", err);
  }
}

export interface SearchResult {
  feedbackId: string;
  content: string;
  channel: string;
  customerLabel: string | null;
  sentiment: string;
  createdAt: Date;
  similarity: number;
}

// Scoped Cosine Similarity Search
export async function semanticSearchFeedback(
  query: string,
  workspaceId: string,
  limit = 5
): Promise<SearchResult[]> {
  try {
    const queryVector = await generateEmbedding(query);
    const vectorStr = `[${queryVector.join(",")}]`;

    // Joint query scoped by workspaceId to ensure tenant isolation
    const results: any[] = await db.$queryRawUnsafe(
      `SELECT e."feedbackId", f.content, f.channel, f."customerLabel", f.sentiment, f."createdAt", (e.vector <=> $1::vector) as distance
       FROM "Embedding" e
       JOIN "Feedback" f ON e."feedbackId" = f.id
       WHERE f."workspaceId" = $2
       ORDER BY distance ASC
       LIMIT $3`,
      vectorStr,
      workspaceId,
      limit
    );

    return results.map((r) => ({
      feedbackId: r.feedbackId,
      content: r.content,
      channel: r.channel,
      customerLabel: r.customerLabel,
      sentiment: r.sentiment,
      createdAt: new Date(r.createdAt),
      similarity: parseFloat((1 - r.distance).toFixed(3)), // Convert Cosine Distance to Cosine Similarity
    }));
  } catch (err) {
    console.warn("pgvector query failed. Falling back to SQL keyword search:", err);

    // Resilient Fallback: Case-insensitive SQL text contains search
    const fallbackItems = await db.feedback.findMany({
      where: {
        workspaceId,
        content: {
          contains: query,
          mode: "insensitive",
        },
      },
      take: limit,
      orderBy: { createdAt: "desc" },
    });

    return fallbackItems.map((f) => ({
      feedbackId: f.id,
      content: f.content,
      channel: f.channel,
      customerLabel: f.customerLabel,
      sentiment: f.sentiment,
      createdAt: f.createdAt,
      similarity: 0.5, // Neutral similarity weight for keyword matches
    }));
  }
}

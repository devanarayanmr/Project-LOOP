import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { semanticSearchFeedback } from "@/lib/search";
import { askLoopSchema } from "@/lib/validation";
import Anthropic from "@anthropic-ai/sdk";

// Initialize Anthropic client lazily
let anthropicClient: Anthropic | null = null;
function getAnthropicClient() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey.startsWith("your-") || apiKey === "") {
    return null;
  }
  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey });
  }
  return anthropicClient;
}

export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const result = askLoopSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const { question } = result.data;

    // 1. Run semantic search to fetch relevant context reviews (falls back to keyword search if pgvector is missing)
    const searchResults = await semanticSearchFeedback(question, session.user.workspaceId, 5);

    if (searchResults.length === 0) {
      return NextResponse.json({
        answer: "Based on the available customer feedback in this workspace, there is not enough data to answer this question. Try adding or simulating feedback reviews first.",
        sources: [],
      });
    }

    // 2. Prepare Context for Claude
    const contextStr = searchResults
      .map((r, idx) => `[Source ${idx + 1}] (Channel: ${r.channel}, Sentiment: ${r.sentiment}, Date: ${r.createdAt.toLocaleDateString()})\n"${r.content}"`)
      .join("\n\n");

    const systemPrompt = `You are a Voice-of-Customer AI assistant for the platform LOOP.
Your goal is to answer the user's question about customer feedback based strictly on the provided reviews.

Grounding Context:
${contextStr}

Instructions:
1. Answer the question using ONLY the facts and quotes provided in the Grounding Context.
2. Cite your sources using [Source 1], [Source 2], etc. inside your sentences when referencing statements.
3. If the context does not contain enough information to address the question, respond with: "Based on the available customer feedback, there is not enough information to answer this question."
4. Do NOT invent, extrapolate, or guess any metrics or feedback statements. Be objective, professional, and concise.`;

    const client = getAnthropicClient();
    let answer = "";

    if (!client) {
      // API Key missing fallback: Mock response using the retrieved context to keep the app working
      console.warn("Anthropic API key is not configured. Generating rule-based mock answer.");
      answer = `[Mock Q&A Answer (Claude API key is not configured)]\n\nI found ${searchResults.length} relevant feedback records in this workspace:\n\n` +
        searchResults.map((r, idx) => `- [Source ${idx + 1}] mentions performance/onboarding: "${r.content.substring(0, 100)}..."`).join("\n");
    } else {
      // Call Claude 3.5 Sonnet for rich narrative Q&A
      const message = await client.messages.create({
        model: "claude-3-5-sonnet-20240620",
        max_tokens: 800,
        temperature: 0,
        system: systemPrompt,
        messages: [{ role: "user", content: question }],
      });

      answer = message.content[0].type === "text" ? message.content[0].text : "";
    }

    return NextResponse.json({
      answer,
      sources: searchResults,
    });
  } catch (error: any) {
    console.error("Ask LOOP Q&A error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process Q&A query" },
      { status: 500 }
    );
  }
}

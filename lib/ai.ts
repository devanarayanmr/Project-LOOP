import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { db } from "@/lib/db";
import { Sentiment } from "@prisma/client";

// Schema to validate Claude's classification response
const classificationResponseSchema = z.object({
  sentiment: z.enum(["POS", "NEU", "NEG"]),
  sentimentScore: z.number().min(-1).max(1),
  themes: z.array(z.string()),
  featureArea: z.string().optional().nullable(),
  rationale: z.string().optional().nullable(),
});

export type ClassificationResult = z.infer<typeof classificationResponseSchema>;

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

// Local rule-based fallback classifier
function runRuleBasedClassifier(content: string): ClassificationResult {
  const text = content.toLowerCase();
  const themes: string[] = [];
  let sentiment: "POS" | "NEU" | "NEG" = "NEU";
  let sentimentScore = 0.0;
  let featureArea = "General";
  let rationale = "Rule-based keyword fallback classifier.";

  // Keyword check for themes
  if (text.includes("onboard") || text.includes("walkthrough") || text.includes("setup") || text.includes("tutorial")) {
    themes.push("Onboarding");
    featureArea = "Onboarding";
  }
  if (text.includes("slow") || text.includes("lag") || text.includes("timeout") || text.includes("speed") || text.includes("performance") || text.includes("crash")) {
    themes.push("Performance");
    featureArea = "Core App Performance";
  }
  if (text.includes("billing") || text.includes("charge") || text.includes("refund") || text.includes("invoice") || text.includes("card")) {
    themes.push("Billing");
    featureArea = "Billing Portal";
  }
  if (text.includes("mobile") || text.includes("phone") || text.includes("ios") || text.includes("android") || text.includes("app store")) {
    themes.push("Mobile Experience");
    featureArea = "Responsive Mobile View";
  }
  if (text.includes("slack") || text.includes("teams") || text.includes("webhook") || text.includes("integration") || text.includes("connect")) {
    themes.push("Integrations");
    featureArea = "Integrations API";
  }
  if (text.includes("support") || text.includes("help") || text.includes("ticket") || text.includes("agent")) {
    themes.push("Customer Support");
    featureArea = "Help Center & Support";
  }
  if (text.includes("pricing") || text.includes("cost") || text.includes("expensive") || text.includes("cheap")) {
    themes.push("Pricing");
    featureArea = "Pricing Structure";
  }

  // Sentiment scoring based on keywords
  const positiveWords = ["love", "great", "awesome", "fantastic", "smooth", "excellent", "superb", "help", "perfect", "instant"];
  const negativeWords = ["broken", "crashed", "annoying", "refund", "hate", "unusable", "terrible", "slow", "fail", "double-billed", "bug"];

  let positiveCount = 0;
  let negativeCount = 0;

  positiveWords.forEach(word => {
    if (text.includes(word)) positiveCount++;
  });
  negativeWords.forEach(word => {
    if (text.includes(word)) negativeCount++;
  });

  if (positiveCount > negativeCount) {
    sentiment = "POS";
    sentimentScore = 0.5 + Math.min(0.5, (positiveCount - negativeCount) * 0.15);
  } else if (negativeCount > positiveCount) {
    sentiment = "NEG";
    sentimentScore = -0.5 - Math.min(0.5, (negativeCount - positiveCount) * 0.15);
  } else {
    sentiment = "NEU";
    sentimentScore = 0.0;
  }

  return {
    sentiment,
    sentimentScore: parseFloat(sentimentScore.toFixed(2)),
    themes: themes.length > 0 ? themes : ["Other"],
    featureArea,
    rationale,
  };
}

// Principal Classification Function
export async function classifyFeedbackContent(
  content: string,
  workspaceId: string
): Promise<ClassificationResult> {
  const client = getAnthropicClient();
  
  if (!client) {
    console.warn("Anthropic API key not configured or invalid. Falling back to keyword rule-based classifier.");
    return runRuleBasedClassifier(content);
  }

  // 1. Fetch existing themes in this workspace to feed as choice options to Claude
  const existingThemes = await db.theme.findMany({
    where: { workspaceId },
    select: { name: true },
  });
  const themeListStr = existingThemes.map((t) => t.name).join(", ");

  const prompt = `You are an AI customer feedback classifier. Your task is to analyze the following user feedback and classify it.

Feedback content to classify:
"${content}"

Available themes in this workspace:
${themeListStr ? `[${themeListStr}]` : "No themes created yet."}

Instructions:
1. Determine the overall sentiment of the feedback:
   - "POS" (Positive)
   - "NEU" (Neutral)
   - "NEG" (Negative)
2. Assign a sentimentScore between -1.0 (extremely negative) and 1.0 (extremely positive).
3. Associate this feedback with themes. Reuse name(s) from the "Available themes in this workspace" list if any fit. If none fit, you may suggest a new theme. New themes must be a single, short, capital-letter phrase (e.g. "Mobile Experience", "Billing", "Dashboard"). Do not create more than 2 themes for a single feedback item.
4. Identify the primary "featureArea" (e.g. "Authentication", "Exports", "General").
5. Write a short, one-sentence "rationale" explaining your classifications.

You MUST respond with a strictly formatted JSON object matching this schema, and NOTHING else. Do not wrap in markdown code blocks. Do not write text before or after the JSON.

Expected JSON format:
{
  "sentiment": "POS" | "NEU" | "NEG",
  "sentimentScore": number,
  "themes": ["ThemeName1", "ThemeName2"],
  "featureArea": "string",
  "rationale": "string"
}
`;

  let attempts = 0;
  while (attempts < 2) {
    try {
      attempts++;
      const message = await client.messages.create({
        model: "claude-3-haiku-20240307", // Fast and efficient for classification tasks
        max_tokens: 500,
        temperature: 0,
        messages: [{ role: "user", content: prompt }],
      });

      const responseText = message.content[0].type === "text" ? message.content[0].text : "";
      
      // Clean potential markdown blocks out of the response
      let cleanJsonText = responseText.trim();
      if (cleanJsonText.startsWith("```json")) {
        cleanJsonText = cleanJsonText.substring(7);
      } else if (cleanJsonText.startsWith("```")) {
        cleanJsonText = cleanJsonText.substring(3);
      }
      if (cleanJsonText.endsWith("```")) {
        cleanJsonText = cleanJsonText.substring(0, cleanJsonText.length - 3);
      }
      cleanJsonText = cleanJsonText.trim();

      const parsedData = JSON.parse(cleanJsonText);
      const validatedData = classificationResponseSchema.parse(parsedData);
      
      return validatedData;
    } catch (err) {
      console.warn(`AI classification attempt ${attempts} failed:`, err);
      if (attempts >= 2) {
        throw err;
      }
    }
  }

  // Fallback if loop escapes
  return runRuleBasedClassifier(content);
}

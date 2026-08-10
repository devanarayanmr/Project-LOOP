import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { generateReportSchema } from "@/lib/validation";
import { Sentiment } from "@prisma/client";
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

// GET - List all reports in the workspace
export async function GET(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const reports = await db.report.findMany({
      where: {
        workspaceId: session.user.workspaceId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(reports);
  } catch (error: any) {
    console.error("GET reports error:", error);
    return NextResponse.json(
      { error: "Failed to fetch reports list" },
      { status: 500 }
    );
  }
}

// POST - Generate a new Voice-of-Customer report
export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // RBAC: VIEWERS cannot generate reports
    if (session.user.role === "VIEWER") {
      return NextResponse.json(
        { error: "Forbidden: Viewer role cannot generate reports" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const result = generateReportSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const { title, periodStart, periodEnd } = result.data;

    // Enforce date ranges boundaries
    const dateQuery = {
      workspaceId: session.user.workspaceId,
      createdAt: {
        gte: periodStart,
        lte: periodEnd,
      },
    };

    // 1. Calculate factual statistics in code
    const totalFeedback = await db.feedback.count({ where: dateQuery });

    if (totalFeedback === 0) {
      return NextResponse.json(
        { error: "No customer feedback found within the selected date range. Cannot generate report." },
        { status: 400 }
      );
    }

    const posCount = await db.feedback.count({ where: { ...dateQuery, sentiment: Sentiment.POS } });
    const neuCount = await db.feedback.count({ where: { ...dateQuery, sentiment: Sentiment.NEU } });
    const negCount = await db.feedback.count({ where: { ...dateQuery, sentiment: Sentiment.NEG } });

    const scoreAggregate = await db.feedback.aggregate({
      where: dateQuery,
      _avg: {
        sentimentScore: true,
      },
    });
    const avgScore = parseFloat((scoreAggregate._avg.sentimentScore || 0.0).toFixed(2));

    // Fetch top 3 POS and NEG quotes for grounding
    const posFeedbacks = await db.feedback.findMany({
      where: { ...dateQuery, sentiment: Sentiment.POS },
      take: 3,
      select: { content: true, channel: true },
    });

    const negFeedbacks = await db.feedback.findMany({
      where: { ...dateQuery, sentiment: Sentiment.NEG },
      take: 3,
      select: { content: true, channel: true },
    });

    // Fetch theme counts in this range
    const themesWithCounts = await db.theme.findMany({
      where: { workspaceId: session.user.workspaceId },
      include: {
        _count: {
          select: {
            feedback: {
              where: {
                feedback: {
                  createdAt: { gte: periodStart, lte: periodEnd },
                },
              },
            },
          },
        },
      },
      orderBy: {
        feedback: { _count: "desc" },
      },
      take: 5,
    });

    const themeListText = themesWithCounts
      .map((t) => `- ${t.name}: ${t._count.feedback} feedbacks`)
      .join("\n");

    const posQuotesText = posFeedbacks.map((f, idx) => `Quote ${idx + 1} (${f.channel}): "${f.content}"`).join("\n\n");
    const negQuotesText = negFeedbacks.map((f, idx) => `Quote ${idx + 1} (${f.channel}): "${f.content}"`).join("\n\n");

    // 2. Call Claude AI to build the report narrative
    const client = getAnthropicClient();
    let reportMarkdown = "";

    const prompt = `You are a Customer Experience Director. Generate a professional executive Voice-of-the-Customer (VoC) report for the board of directors.

Title: ${title}
Period: ${periodStart.toLocaleDateString()} to ${periodEnd.toLocaleDateString()}

FACTUAL DATA CALCULATED (Do NOT invent, fabricate, or modify these statistics):
- Total feedback records: ${totalFeedback}
- Positive sentiment count: ${posCount}
- Neutral sentiment count: ${neuCount}
- Negative sentiment count: ${negCount}
- Average satisfaction score (-1 to 1): ${avgScore}

Top Customer Themes:
${themeListText || "No themes identified."}

Representative Customer Quotes:
Positive quotes:
${posQuotesText || "No positive quotes in range."}

Negative quotes:
${negQuotesText || "No negative quotes in range."}

Format the report using Markdown with the following headers:
# Executive Summary
Provide a high-level summary of customer mood, highlighting key concerns.

# Sentiment & Metrics Analysis
Explain the proportions of positive, neutral, and negative feedbacks, as well as the average score.

# Core Theme Deep-Dive
Discuss the top themes, explaining why they are trending. Refer to the data.

# Representative Customer Voices
Highlight the customer quotes provided in the context to explain actual customer problems.

# Strategic Recommendations
Provide 3 concrete, actionable recommendations for product, marketing, or engineering teams based strictly on the findings.

Make sure the output is professional, objective, and contains only the markdown report text.`;

    if (!client) {
      console.warn("Anthropic API key is not configured. Generating rule-based mock report.");
      reportMarkdown = `# Executive Summary (Mock Report)
During this period, we parsed **${totalFeedback}** customer feedback reviews. Customer sentiment is average with a satisfaction rating of **${avgScore}**.

# Sentiment & Metrics Analysis
- **Positive reviews**: ${posCount}
- **Neutral reviews**: ${neuCount}
- **Negative reviews**: ${negCount}

# Core Theme Deep-Dive
The top topics highlighted are:
${themeListText || "None"}

# Representative Customer Voices
- *Positive*: "${posFeedbacks[0]?.content || "No positive comments."}"
- *Negative*: "${negFeedbacks[0]?.content || "No negative comments."}"

# Strategic Recommendations
1. Address the primary concerns in the top themes.
2. Triage negative comments to avoid churn.
3. Capitalize on positive features to drive growth.
`;
    } else {
      const message = await client.messages.create({
        model: "claude-3-5-sonnet-20240620",
        max_tokens: 1500,
        temperature: 0.1,
        messages: [{ role: "user", content: prompt }],
      });
      reportMarkdown = message.content[0].type === "text" ? message.content[0].text : "";
    }

    // 3. Save report in PostgreSQL
    const newReport = await db.report.create({
      data: {
        title,
        periodStart,
        periodEnd,
        contentJson: {
          markdown: reportMarkdown,
          stats: {
            totalFeedback,
            posCount,
            neuCount,
            negCount,
            avgScore,
          },
        },
        workspaceId: session.user.workspaceId,
        generatedBy: session.user.email || "System",
      },
    });

    return NextResponse.json(newReport, { status: 201 });
  } catch (error: any) {
    console.error("POST reports error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate report" },
      { status: 500 }
    );
  }
}

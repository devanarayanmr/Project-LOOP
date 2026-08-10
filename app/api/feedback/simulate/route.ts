import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { Sentiment, FeedbackStatus } from "@prisma/client";

const SIMULATED_TEMPLATES = [
  {
    content: "The dashboard is beautiful and the charts render really fast. However, I need a way to export them as PDF documents for my weekly stakeholder meetings.",
    channel: "NPS Survey",
    sentiment: Sentiment.POS,
    sentimentScore: 0.8,
    customerLabel: "Enterprise Account",
  },
  {
    content: "We had a billing issue where our card was charged twice for the renewal. Please issue a refund for the duplicate transaction as soon as possible.",
    channel: "Support Ticket",
    sentiment: Sentiment.NEG,
    sentimentScore: -0.9,
    customerLabel: "Pro Plan Member",
  },
  {
    content: "The mobile view is completely broken. On my iPhone, the sidebar overlaps the main tables and makes the action buttons unclickable.",
    channel: "App Store",
    sentiment: Sentiment.NEG,
    sentimentScore: -0.75,
    customerLabel: "Mobile User",
  },
  {
    content: "I connected my Slack integration and got it configured in less than 5 minutes. The real-time notification alerts work flawlessly!",
    channel: "Community Post",
    sentiment: Sentiment.POS,
    sentimentScore: 0.95,
    customerLabel: "Developer",
  },
  {
    content: "SSO login is nice, but I keep getting kicked out of my session every hour. Having to re-authenticate so frequently is killing my workflow.",
    channel: "Support Ticket",
    sentiment: Sentiment.NEG,
    sentimentScore: -0.5,
    customerLabel: "Daily Operator",
  },
  {
    content: "The app loads okay, but exporting a CSV file containing more than 1,000 rows takes nearly a minute. Can you optimize the database queries?",
    channel: "Community Post",
    sentiment: Sentiment.NEU,
    sentimentScore: -0.2,
    customerLabel: "Data Analyst",
  },
  {
    content: "Excellent customer support response times. The engineering team resolved my API routing bug within two hours of submission.",
    channel: "Support Ticket",
    sentiment: Sentiment.POS,
    sentimentScore: 0.98,
    customerLabel: "Free Trial Tester",
  },
  {
    content: "The pricing seems a bit high for small teams. I would love to see a cheaper starter tier for under 3 members.",
    channel: "Sales Call",
    sentiment: Sentiment.NEU,
    sentimentScore: 0.0,
    customerLabel: "Prospect SMB",
  },
];

export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // RBAC check: VIEWER cannot run simulation
    if (session.user.role === "VIEWER") {
      return NextResponse.json(
        { error: "Forbidden: Viewer role cannot run channel simulation" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const count = Math.max(1, Math.min(25, body.count || 5));

    const simulatedItems: any[] = [];

    for (let i = 0; i < count; i++) {
      // Pick a random template
      const template = SIMULATED_TEMPLATES[Math.floor(Math.random() * SIMULATED_TEMPLATES.length)];
      
      // Randomize date within the last 5 days
      const daysAgo = Math.floor(Math.random() * 5);
      const date = new Date();
      date.setDate(date.getDate() - daysAgo);

      // Add slight score variation to mock realistic changes
      let score = template.sentimentScore + (Math.random() * 0.1 - 0.05);
      score = Math.max(-1.0, Math.min(1.0, score));

      // Append random number to source ref
      const sourceRef = `SIM-${Math.floor(100000 + Math.random() * 900000)}`;

      simulatedItems.push({
        content: template.content,
        channel: template.channel,
        customerLabel: template.customerLabel,
        sourceRef,
        createdAt: date,
        workspaceId: session.user.workspaceId,
        sentiment: template.sentiment,
        sentimentScore: parseFloat(score.toFixed(2)),
        status: FeedbackStatus.NEW,
      });
    }

    if (simulatedItems.length > 0) {
      await db.feedback.createMany({
        data: simulatedItems,
      });
    }

    return NextResponse.json({
      message: `Successfully simulated and imported ${simulatedItems.length} feedback items.`,
      count: simulatedItems.length,
    });
  } catch (error: any) {
    console.error("Simulation error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to generate simulated feedback" },
      { status: 500 }
    );
  }
}

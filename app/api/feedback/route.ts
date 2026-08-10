import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { createFeedbackSchema } from "@/lib/validation";
import { Sentiment, FeedbackStatus } from "@prisma/client";
import { classifyFeedbackContent } from "@/lib/ai";
import { saveFeedbackEmbedding } from "@/lib/search";

// Role-based helper to enforce RBAC
function checkRBAC(role: string, allowed: string[]) {
  return allowed.includes(role);
}

// GET - Paginated, filtered feedback list
export async function GET(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "10")));
    const search = searchParams.get("search") || "";
    const channel = searchParams.get("channel") || "";
    const sentiment = searchParams.get("sentiment") || "";
    const status = searchParams.get("status") || "";
    const themeId = searchParams.get("theme") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";

    // Build filter query scoped to the workspaceId
    const where: any = {
      workspaceId: session.user.workspaceId,
    };

    if (search) {
      where.content = {
        contains: search,
        mode: "insensitive",
      };
    }

    if (channel) {
      where.channel = channel;
    }

    if (sentiment) {
      where.sentiment = sentiment as Sentiment;
    }

    if (status) {
      where.status = status as FeedbackStatus;
    }

    if (themeId) {
      where.themes = {
        some: {
          themeId: themeId,
        },
      };
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    const [items, total] = await Promise.all([
      db.feedback.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          themes: {
            include: {
              theme: true,
            },
          },
        },
      }),
      db.feedback.count({ where }),
    ]);

    return NextResponse.json({
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("GET feedback error:", error);
    return NextResponse.json(
      { error: "Failed to fetch feedback" },
      { status: 500 }
    );
  }
}

// POST - Ingest a single feedback record manually
export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // RBAC: VIEWER cannot modify feedback
    if (!checkRBAC(session.user.role, ["ADMIN", "ANALYST"])) {
      return NextResponse.json({ error: "Forbidden: Viewer role cannot add feedback" }, { status: 403 });
    }

    const body = await req.json();
    const result = createFeedbackSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const { content, channel, customerLabel, sourceRef, createdAt } = result.data;

    // 1. Run AI Classification (handles rule-based fallback if API key is not present)
    let sentiment: Sentiment = "NEU";
    let sentimentScore = 0.0;
    let themes: string[] = [];

    try {
      const classification = await classifyFeedbackContent(content, session.user.workspaceId);
      sentiment = classification.sentiment as Sentiment;
      sentimentScore = classification.sentimentScore;
      themes = classification.themes;
    } catch (aiErr) {
      console.warn("Auto-classification failed on feedback creation:", aiErr);
    }

    // 2. Insert feedback and map themes in a single transaction
    const feedback = await db.$transaction(async (tx) => {
      const created = await tx.feedback.create({
        data: {
          content,
          channel,
          customerLabel,
          sourceRef,
          createdAt: createdAt || new Date(),
          workspaceId: session.user.workspaceId,
          sentiment,
          sentimentScore,
          status: "NEW",
        },
      });

      for (const themeName of themes) {
        const theme = await tx.theme.upsert({
          where: {
            workspaceId_name: {
              workspaceId: session.user.workspaceId,
              name: themeName,
            },
          },
          update: {},
          create: {
            name: themeName,
            color: ["indigo", "emerald", "amber", "violet", "sky", "pink", "cyan"][Math.floor(Math.random() * 7)],
            workspaceId: session.user.workspaceId,
          },
        });

        await tx.feedbackTheme.create({
          data: {
            feedbackId: created.id,
            themeId: theme.id,
            confidence: 0.9,
          },
        });
      }

      return tx.feedback.findUnique({
        where: { id: created.id },
        include: {
          themes: {
            include: {
              theme: true,
            },
          },
        },
      });
    });

    if (feedback) {
      try {
        await saveFeedbackEmbedding(feedback.id, feedback.content);
      } catch (embErr) {
        console.warn("Failed to generate embedding during manual ingest:", embErr);
      }
    }

    return NextResponse.json(feedback, { status: 201 });
  } catch (error: any) {
    console.error("POST feedback error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create feedback" },
      { status: 500 }
    );
  }
}

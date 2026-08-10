import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { classifyFeedbackContent } from "@/lib/ai";
import { Sentiment } from "@prisma/client";

export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // RBAC: VIEWERS cannot trigger classification
    if (session.user.role === "VIEWER") {
      return NextResponse.json(
        { error: "Forbidden: Viewer role cannot classify feedback" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { feedbackId } = body;

    if (!feedbackId) {
      return NextResponse.json({ error: "Missing feedbackId" }, { status: 400 });
    }

    // 1. Fetch feedback matching workspace
    const feedback = await db.feedback.findFirst({
      where: {
        id: feedbackId,
        workspaceId: session.user.workspaceId,
      },
    });

    if (!feedback) {
      return NextResponse.json(
        { error: "Feedback not found or access denied" },
        { status: 404 }
      );
    }

    // 2. Run Classification (handles fallback internally if Claude fails)
    const result = await classifyFeedbackContent(feedback.content, session.user.workspaceId);

    // 3. Save classification results inside a transaction
    const updatedFeedback = await db.$transaction(async (tx) => {
      // Clear existing feedback-theme mappings
      await tx.feedbackTheme.deleteMany({
        where: { feedbackId: feedback.id },
      });

      // Update feedback fields
      const updated = await tx.feedback.update({
        where: { id: feedback.id },
        data: {
          sentiment: result.sentiment as Sentiment,
          sentimentScore: result.sentimentScore,
        },
      });

      // Map new themes
      for (const themeName of result.themes) {
        // Find or create theme in this workspace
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

        // Link theme to feedback
        await tx.feedbackTheme.create({
          data: {
            feedbackId: feedback.id,
            themeId: theme.id,
            confidence: 0.9,
          },
        });
      }

      return tx.feedback.findUnique({
        where: { id: feedback.id },
        include: {
          themes: {
            include: {
              theme: true,
            },
          },
        },
      });
    });

    return NextResponse.json(updatedFeedback);
  } catch (error: any) {
    console.error("AI Manual Classification error:", error);
    return NextResponse.json(
      { error: error.message || "Classification execution failed" },
      { status: 500 }
    );
  }
}

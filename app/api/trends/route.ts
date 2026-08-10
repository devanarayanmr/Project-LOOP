import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const currentThreshold = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
    const previousThreshold = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Fetch all themes along with their feedback connections
    const themes = await db.theme.findMany({
      where: {
        workspaceId: session.user.workspaceId,
      },
      include: {
        feedback: {
          include: {
            feedback: {
              select: {
                createdAt: true,
                sentiment: true,
              },
            },
          },
        },
      },
    });

    const trends = themes.map((theme) => {
      let currentCount = 0;
      let previousCount = 0;
      let totalConfidenceSum = 0;
      let positiveCount = 0;
      let neutralCount = 0;
      let negativeCount = 0;

      theme.feedback.forEach((ft) => {
        const itemDate = new Date(ft.feedback.createdAt);
        totalConfidenceSum += ft.confidence;

        // Current period: [15 days ago, now]
        if (itemDate >= currentThreshold) {
          currentCount++;
          if (ft.feedback.sentiment === "POS") positiveCount++;
          else if (ft.feedback.sentiment === "NEU") neutralCount++;
          else if (ft.feedback.sentiment === "NEG") negativeCount++;
        }
        // Previous period: [30 days ago, 15 days ago)
        else if (itemDate >= previousThreshold && itemDate < currentThreshold) {
          previousCount++;
        }
      });

      const totalItems = theme.feedback.length;
      const averageConfidence = totalItems > 0 ? parseFloat((totalConfidenceSum / totalItems).toFixed(2)) : 1.0;

      // Calculate growth trend percentage change
      let trendDelta = 0;
      if (previousCount > 0) {
        trendDelta = Math.round(((currentCount - previousCount) / previousCount) * 100);
      } else if (currentCount > 0) {
        trendDelta = currentCount * 100; // 100% growth per item if none existed in previous period
      }

      return {
        id: theme.id,
        name: theme.name,
        description: theme.description,
        color: theme.color,
        totalFeedback: totalItems,
        currentVolume: currentCount,
        previousVolume: previousCount,
        trendDelta,
        averageConfidence,
        sentiment: {
          POS: positiveCount,
          NEU: neutralCount,
          NEG: negativeCount,
        },
      };
    });

    // Sort: Themes with volume in current period first, then sorted by overall volume
    trends.sort((a, b) => b.currentVolume - a.currentVolume || b.totalFeedback - a.totalFeedback);

    return NextResponse.json(trends);
  } catch (error: any) {
    console.error("GET themes trends error:", error);
    return NextResponse.json(
      { error: "Failed to load themes trends" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { Sentiment } from "@prisma/client";

export async function GET(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const channel = searchParams.get("channel") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";

    // 1. Build where clause
    const where: any = {
      workspaceId: session.user.workspaceId,
    };

    if (channel) {
      where.channel = channel;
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

    // 2. Fetch aggregates
    const totalFeedback = await db.feedback.count({ where });

    const negativeFeedback = await db.feedback.count({
      where: {
        ...where,
        sentiment: Sentiment.NEG,
      },
    });

    const negativePercentage = totalFeedback > 0 
      ? parseFloat(((negativeFeedback / totalFeedback) * 100).toFixed(1))
      : 0;

    // 3. Weekly changes (this week vs last week)
    const now = new Date();
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    const thisWeekCount = await db.feedback.count({
      where: {
        ...where,
        createdAt: { gte: sevenDaysAgo },
      },
    });

    const lastWeekCount = await db.feedback.count({
      where: {
        ...where,
        createdAt: {
          gte: fourteenDaysAgo,
          lt: sevenDaysAgo,
        },
      },
    });

    const weeklyDelta = lastWeekCount > 0 
      ? Math.round(((thisWeekCount - lastWeekCount) / lastWeekCount) * 100)
      : thisWeekCount * 100; // Growth delta from zero

    // 4. Sentiment breakdown
    const posCount = await db.feedback.count({ where: { ...where, sentiment: Sentiment.POS } });
    const neuCount = await db.feedback.count({ where: { ...where, sentiment: Sentiment.NEU } });
    const negCount = await db.feedback.count({ where: { ...where, sentiment: Sentiment.NEG } });

    const sentimentBreakdown = [
      { name: "Positive", value: posCount, color: "#10b981" },
      { name: "Neutral", value: neuCount, color: "#64748b" },
      { name: "Negative", value: negCount, color: "#f43f5e" },
    ];

    // 5. Theme Breakdown matching filters
    const themesWithCounts = await db.theme.findMany({
      where: {
        workspaceId: session.user.workspaceId,
      },
      include: {
        _count: {
          select: {
            feedback: {
              where: {
                feedback: where,
              },
            },
          },
        },
      },
      orderBy: {
        feedback: {
          _count: "desc",
        },
      },
      take: 6,
    });

    const topThemes = themesWithCounts
      .map((t) => ({
        name: t.name,
        count: t._count.feedback,
        color: t.color,
      }))
      .filter((t) => t.count > 0); // Only return themes that have linked items matching the active filters

    // 6. Volume over time (grouped by day in JS)
    const feedbacksForDates = await db.feedback.findMany({
      where,
      select: {
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    const dateGroups: Record<string, number> = {};
    
    // Fill in last 14 days with 0 by default to ensure continuity if no dates filtered
    if (!startDate && feedbacksForDates.length === 0) {
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
        dateGroups[key] = 0;
      }
    }

    feedbacksForDates.forEach((f) => {
      const dateStr = f.createdAt.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
      dateGroups[dateStr] = (dateGroups[dateStr] || 0) + 1;
    });

    const volumeOverTime = Object.keys(dateGroups).map((date) => ({
      date,
      count: dateGroups[date],
    }));

    return NextResponse.json({
      stats: {
        totalFeedback,
        negativePercentage,
        newThisWeek: thisWeekCount,
        weeklyDelta,
      },
      sentimentBreakdown,
      topThemes,
      volumeOverTime,
    });
  } catch (error: any) {
    console.error("GET dashboard analytics error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}

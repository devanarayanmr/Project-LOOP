import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { FeedbackStatus } from "@prisma/client";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // RBAC: VIEWER cannot modify feedback status
    if (session.user.role === "VIEWER") {
      return NextResponse.json(
        { error: "Forbidden: Viewer role cannot modify feedback" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { status } = body;

    if (!status || !Object.values(FeedbackStatus).includes(status)) {
      return NextResponse.json(
        { error: "Invalid status value" },
        { status: 400 }
      );
    }

    // Verify ownership and update in a single scoped query
    const updatedFeedback = await db.feedback.updateMany({
      where: {
        id: params.id,
        workspaceId: session.user.workspaceId,
      },
      data: {
        status: status as FeedbackStatus,
      },
    });

    if (updatedFeedback.count === 0) {
      return NextResponse.json(
        { error: "Feedback not found or access denied" },
        { status: 404 }
      );
    }

    // Fetch the updated item to return it
    const feedback = await db.feedback.findUnique({
      where: { id: params.id },
      include: {
        themes: {
          include: {
            theme: true,
          },
        },
      },
    });

    return NextResponse.json(feedback);
  } catch (error: any) {
    console.error("PATCH feedback error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update feedback" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // RBAC: Only ADMIN can delete feedback
    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Only Admin role can delete feedback" },
        { status: 403 }
      );
    }

    // Enforce workspace-isolated deletion
    const deletedCount = await db.feedback.deleteMany({
      where: {
        id: params.id,
        workspaceId: session.user.workspaceId,
      },
    });

    if (deletedCount.count === 0) {
      return NextResponse.json(
        { error: "Feedback not found or access denied" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Feedback deleted successfully" });
  } catch (error: any) {
    console.error("DELETE feedback error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete feedback" },
      { status: 500 }
    );
  }
}

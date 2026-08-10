import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { Role } from "@prisma/client";

// GET - List all members in the current workspace
export async function GET(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const users = await db.user.findMany({
      where: {
        workspaceId: session.user.workspaceId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return NextResponse.json(users);
  } catch (error: any) {
    console.error("GET workspace users error:", error);
    return NextResponse.json(
      { error: "Failed to fetch workspace users" },
      { status: 500 }
    );
  }
}

// PATCH - Update a member's role (Admin only)
export async function PATCH(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // RBAC: Only ADMIN can change roles
    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Forbidden: Only Administrators can modify user roles" },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { userId, role } = body;

    if (!userId || !role || !Object.values(Role).includes(role)) {
      return NextResponse.json(
        { error: "Missing or invalid userId or role" },
        { status: 400 }
      );
    }

    // Prevent changing your own role (to avoid locking oneself out of admin access)
    if (userId === session.user.id) {
      return NextResponse.json(
        { error: "Cannot change your own role to prevent admin lockout" },
        { status: 400 }
      );
    }

    // Enforce workspace-isolated role update
    const updatedCount = await db.user.updateMany({
      where: {
        id: userId,
        workspaceId: session.user.workspaceId,
      },
      data: {
        role: role as Role,
      },
    });

    if (updatedCount.count === 0) {
      return NextResponse.json(
        { error: "Member not found or access denied" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "User role updated successfully" });
  } catch (error: any) {
    console.error("PATCH workspace user error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update member role" },
      { status: 500 }
    );
  }
}

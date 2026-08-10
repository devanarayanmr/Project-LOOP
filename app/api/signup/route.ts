import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import * as bcrypt from "bcryptjs";
import { z } from "zod";

const signupSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 digits"),
  workspaceName: z.string().min(1, "Workspace name is required"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const result = signupSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { error: result.error.issues[0].message },
        { status: 400 }
      );
    }

    const { name, email, password, workspaceName } = result.data;
    const normalizedEmail = email.toLowerCase();

    // Run in transaction to ensure either both user & workspace are created or none
    const newUser = await db.$transaction(async (tx) => {
      // 1. Check if user already exists
      const existingUser = await tx.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (existingUser) {
        throw new Error("A user with this email already exists");
      }

      // 2. Create the workspace
      const workspace = await tx.workspace.create({
        data: {
          name: workspaceName,
        },
      });

      // 3. Hash the password
      const passwordHash = await bcrypt.hash(password, 10);

      // 4. Create the user as ADMIN
      const user = await tx.user.create({
        data: {
          name,
          email: normalizedEmail,
          passwordHash,
          role: "ADMIN",
          workspaceId: workspace.id,
        },
      });

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        workspaceId: user.workspaceId,
      };
    });

    return NextResponse.json(
      { message: "Registration successful", user: newUser },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Signup error:", error);
    return NextResponse.json(
      { error: error.message || "An unexpected error occurred during signup" },
      { status: 400 }
    );
  }
}

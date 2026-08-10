import { NextResponse } from "next/server";
import { getAuthSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { csvRowSchema } from "@/lib/validation";
import { parse } from "csv-parse/sync";

export async function POST(req: Request) {
  try {
    const session = await getAuthSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // RBAC: VIEWER cannot import feedback
    if (session.user.role === "VIEWER") {
      return NextResponse.json(
        { error: "Forbidden: Viewer role cannot import feedback" },
        { status: 403 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const csvText = await file.text();
    let records: any[] = [];

    try {
      records = parse(csvText, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } catch (parseErr: any) {
      return NextResponse.json(
        { error: `Failed to parse CSV file: ${parseErr.message}` },
        { status: 400 }
      );
    }

    const validItems: any[] = [];
    const validationErrors: Array<{ row: number; errors: string[] }> = [];

    records.forEach((record, index) => {
      // Standardize fields to match expected format
      const rowData = {
        content: record.content || record.Content,
        channel: record.channel || record.Channel,
        customer_label: record.customer_label || record.customer_Label || record.CustomerLabel || record["customer label"],
        created_at: record.created_at || record.created_At || record.CreatedAt || record["created at"] || null,
      };

      const result = csvRowSchema.safeParse(rowData);

      if (!result.success) {
        validationErrors.push({
          row: index + 2, // 1-indexed, +1 for header row
          errors: result.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`),
        });
      } else {
        validItems.push({
          content: result.data.content,
          channel: result.data.channel,
          customerLabel: result.data.customer_label,
          createdAt: result.data.created_at || new Date(),
          workspaceId: session.user.workspaceId,
          sentiment: "NEU",
          sentimentScore: 0.0,
          status: "NEW",
        });
      }
    });

    if (validItems.length > 0) {
      await db.feedback.createMany({
        data: validItems,
      });
    }

    return NextResponse.json({
      successCount: validItems.length,
      failCount: validationErrors.length,
      errors: validationErrors,
    });
  } catch (error: any) {
    console.error("CSV Import error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to process CSV file" },
      { status: 500 }
    );
  }
}

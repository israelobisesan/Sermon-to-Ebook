import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateDocxEbook } from "@/lib/document";
import { join } from "path";
import { mkdir } from "fs/promises";

export async function POST(req: NextRequest) {
  try {
    // =========================
    // 1. INPUT
    // =========================
    const body = await req.json();
    const { ebookId } = body;

    if (!ebookId) {
      return NextResponse.json(
        { error: "ebookId is required" },
        { status: 400 }
      );
    }

    // =========================
    // 2. FETCH EBOOK
    // =========================
    const ebook = await prisma.ebook.findUnique({
      where: { id: ebookId },
      include: {
        concept: true,
      },
    });

    if (!ebook) {
      return NextResponse.json(
        { error: "Ebook not found" },
        { status: 404 }
      );
    }

    if (!ebook.outline || !ebook.chapters) {
      return NextResponse.json(
        { error: "Outline or chapters missing" },
        { status: 400 }
      );
    }

    const outline = ebook.outline as string[];
    const chapters = ebook.chapters as any[];

    // =========================
    // 3. VALIDATE COMPLETION
    // =========================
    if (chapters.length !== outline.length) {
      return NextResponse.json(
        { error: "Not all chapters generated yet" },
        { status: 400 }
      );
    }

    for (let i = 0; i < chapters.length; i++) {
      if (!chapters[i]) {
        return NextResponse.json(
          { error: `Chapter ${i + 1} missing` },
          { status: 400 }
        );
      }
    }

    // =========================
    // 4. PREPARE FILE
    // =========================
    const outputDir = join(process.cwd(), "public", "uploads", "outputs");
    await mkdir(outputDir, { recursive: true });

    const sanitizedTitle = (ebook.title || "ebook")
      .replace(/[^a-z0-9]/gi, "_")
      .toLowerCase();

    const filename = `${Date.now()}_${sanitizedTitle}.docx`;
    const filepath = join(outputDir, filename);

    // =========================
    // 5. GENERATE DOCX
    // =========================
    await generateDocxEbook(
      {
        title: ebook.title || "Untitled Ebook",
        author: undefined,
        chapters: chapters,
        scriptureReferences: [], // optional improvement later
      },
      filepath
    );

    // =========================
    // 6. SAVE TO DB
    // =========================
    const updated = await prisma.ebook.update({
      where: { id: ebookId },
      data: {
        fileUrl: `/uploads/outputs/${filename}`,
        fileName: filename,
        chapterCount: chapters.length,
        status: "completed",
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    // =========================
    // 7. RESPONSE
    // =========================
    return NextResponse.json({
      success: true,
      fileUrl: updated.fileUrl,
    });

  } catch (error) {
    console.error("❌ Compile error:", error);

    return NextResponse.json(
      { error: "Failed to compile ebook" },
      { status: 500 }
    );
  }
}
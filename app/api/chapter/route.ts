import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { writeOneChapter } from "@/lib/openrouter";

// helper
function isRateLimitError(error: any) {
  return (
    typeof error?.message === "string" &&
    error.message.toLowerCase().includes("rate limit")
  );
}

export async function POST(req: NextRequest) {
  try {
    // =========================
    // 1. INPUT
    // =========================
    const body = await req.json();
    const { ebookId, chapterIndex } = body;

    if (!ebookId || typeof chapterIndex !== "number") {
      return NextResponse.json(
        { error: "ebookId and chapterIndex are required" },
        { status: 400 }
      );
    }

    // =========================
    // 2. FETCH EBOOK
    // =========================
    const ebook = await prisma.ebook.findUnique({
      where: { id: ebookId },
      include: {
        concept: {
          include: {
            sermon: true,
          },
        },
      },
    });

    if (!ebook) {
      return NextResponse.json(
        { error: "Ebook not found" },
        { status: 404 }
      );
    }

    if (!ebook.outline || !Array.isArray(ebook.outline)) {
      return NextResponse.json(
        { error: "Outline not generated yet" },
        { status: 400 }
      );
    }

    const sermon = ebook.concept?.sermon;

    if (!sermon?.transcription) {
      return NextResponse.json(
        { error: "Transcription not found" },
        { status: 400 }
      );
    }

    // =========================
    // 3. GET CHAPTER TITLE
    // =========================
    const outline = ebook.outline as string[];

    if (chapterIndex >= outline.length) {
      return NextResponse.json(
        { error: "Invalid chapter index" },
        { status: 400 }
      );
    }

    const chapterTitle = outline[chapterIndex];

    // =========================
    // 4. GENERATE CHAPTER
    // =========================
    const chapter = await writeOneChapter({
      chapterTitle,
      chapterNumber: chapterIndex + 1,
      totalChapters: outline.length,
      concept: {
        title: ebook.title || "",
        description: ebook.concept.description,
        targetAudience: ebook.concept.targetAudience,
      },
      chunk: sermon.transcription,
    });

    // =========================
    // 5. APPEND TO DB
    // =========================
    const existingChapters = Array.isArray(ebook.chapters)
      ? (ebook.chapters as any[])
      : [];

    existingChapters[chapterIndex] = chapter;

    await prisma.ebook.update({
      where: { id: ebookId },
      data: {
        chapters: existingChapters,
        status: "writing",
      },
    });

    // =========================
    // 6. RESPONSE
    // =========================
    return NextResponse.json({
      success: true,
      chapterIndex,
      chapter,
    });

  } catch (error: any) {
    console.error("❌ Chapter generation error:", error);

    if (isRateLimitError(error)) {
      return NextResponse.json(
        {
          error: "Rate limit reached. Please wait about a minute and try again.",
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: "Failed to generate chapter" },
      { status: 500 }
    );
  }
}
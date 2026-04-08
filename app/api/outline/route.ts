import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { generateOutline } from "@/lib/openrouter";

// small helper (optional but clean)
function isRateLimitError(error: any) {
  return (
    typeof error?.message === "string" &&
    error.message.toLowerCase().includes("rate limit")
  );
}

export async function POST(req: NextRequest) {
  try {
    // =========================
    // 1. AUTHENTICATION
    // =========================
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // =========================
    // 2. INPUT VALIDATION
    // =========================
    const body = await req.json();
    const conceptId = body?.conceptId;

    if (!conceptId || typeof conceptId !== "string") {
      return NextResponse.json(
        { error: "conceptId is required" },
        { status: 400 }
      );
    }

    // =========================
    // 3. FETCH CONCEPT + SERMON
    // =========================
    const concept = await prisma.concept.findUnique({
      where: { id: conceptId },
      include: { sermon: true },
    });

    if (!concept) {
      return NextResponse.json(
        { error: "Concept not found" },
        { status: 404 }
      );
    }

    if (!concept.sermon) {
      return NextResponse.json(
        { error: "Sermon not found" },
        { status: 404 }
      );
    }

    if (!concept.sermon.transcription) {
      return NextResponse.json(
        { error: "Transcription not found" },
        { status: 400 }
      );
    }

    // =========================
    // 4. CREATE EBOOK RECORD
    // =========================
    const ebook = await prisma.ebook.create({
      data: {
        conceptId: concept.id,
        sermonId: concept.sermonId,
        userId: (session.user as any).id,
        title: concept.title,
        status: "pending",
      },
    });

    // =========================
    // 5. GENERATE OUTLINE (AI)
    // =========================
    const outline = await generateOutline(
      concept.sermon.transcription,
      {
        title: concept.title,
        description: concept.description,
        targetAudience: concept.targetAudience,
      }
    );

    // =========================
    // 6. SAVE OUTLINE
    // =========================
    const updatedEbook = await prisma.ebook.update({
      where: { id: ebook.id },
      data: {
        outline,
        status: "outline",
      },
    });

    // =========================
    // 7. RESPONSE
    // =========================
    return NextResponse.json({
      success: true,
      ebookId: updatedEbook.id,
      outline: updatedEbook.outline,
    });

  } catch (error: any) {
    console.error("❌ Outline generation error:", error);

    // =========================
    // RATE LIMIT HANDLING
    // =========================
    if (isRateLimitError(error)) {
      return NextResponse.json(
        {
          error: "Rate limit reached. Please wait about a minute and try again.",
        },
        { status: 429 }
      );
    }

    // =========================
    // NETWORK ERROR (OpenRouter)
    // =========================
    if (
      error?.cause?.code === "ENOTFOUND" ||
      error?.cause?.code === "ECONNRESET"
    ) {
      return NextResponse.json(
        {
          error: "Network error. Please check your internet connection.",
        },
        { status: 500 }
      );
    }

    // =========================
    // FALLBACK ERROR
    // =========================
    return NextResponse.json(
      { error: "Failed to generate outline" },
      { status: 500 }
    );
  }
}
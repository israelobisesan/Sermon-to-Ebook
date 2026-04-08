import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import { generateEbook } from "@/lib/openrouter";
import { generateDocxEbook } from "@/lib/document";
import { join } from "path";
import { mkdir } from "fs/promises";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const conceptIds = body?.conceptIds;

    if (!Array.isArray(conceptIds) || conceptIds.length === 0) {
      return NextResponse.json({ error: "No concepts selected" }, { status: 400 });
    }

    const concepts = await prisma.concept.findMany({
      where: { id: { in: conceptIds } },
      include: { sermon: true },
      orderBy: { createdAt: "asc" },
    });

    if (concepts.length === 0) {
      return NextResponse.json({ error: "Concepts not found" }, { status: 404 });
    }

    const sermon = concepts[0].sermon;

    if (!sermon?.transcription) {
      return NextResponse.json({ error: "Transcription not found" }, { status: 404 });
    }

    await prisma.sermon.update({
      where: { id: sermon.id },
      data: { status: "generating" },
    });

    const outputDir = join(process.cwd(), "public", "uploads", "outputs");
    await mkdir(outputDir, { recursive: true });

    const generatedEbooks = [];

    for (let i = 0; i < concepts.length; i++) {
      const concept = concepts[i];

      try {
        const ebookData = await generateEbook(sermon.transcription, {
          title: concept.title,
          description: concept.description,
          targetAudience: concept.targetAudience,
        });

        const sanitizedTitle = concept.title
          .replace(/[^a-z0-9]/gi, "_")
          .toLowerCase();

        const filename = `${Date.now()}_${sanitizedTitle}.docx`;
        const filepath = join(outputDir, filename);

        await generateDocxEbook(
          {
            title: concept.title,
            author: session.user.name || undefined,
            chapters: ebookData.chapters,
            scriptureReferences: ebookData.scriptureReferences,
          },
          filepath
        );

        const ebook = await prisma.ebook.create({
          data: {
            conceptId: concept.id,
            sermonId: sermon.id,
            userId: (session.user as any).id,
            fileUrl: `/uploads/outputs/${filename}`,
            fileName: filename,
            fileFormat: "docx",
            chapterCount: ebookData.chapters.length,
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          },
        });

        generatedEbooks.push(ebook);

        if (i < concepts.length - 1) {
          await sleep(10000);
        }
      } catch (err: any) {
        console.error(`Failed to generate ebook for concept "${concept.title}":`, err);

        if (
          typeof err?.message === "string" &&
          err.message.toLowerCase().includes("rate limit")
        ) {
          await prisma.sermon.update({
            where: { id: sermon.id },
            data: { status: "failed" },
          });

          return NextResponse.json(
            {
              error: "Rate limit reached. Please wait about a minute and try again.",
            },
            { status: 429 }
          );
        }

        throw err;
      }
    }

    await prisma.sermon.update({
      where: { id: sermon.id },
      data: { status: "completed" },
    });

    return NextResponse.json({
      success: true,
      ebooks: generatedEbooks,
    });
  } catch (error: any) {
    console.error("eBook generation error:", error);

    if (
      typeof error?.message === "string" &&
      error.message.toLowerCase().includes("rate limit")
    ) {
      return NextResponse.json(
        { error: "Rate limit reached. Please wait about a minute and try again." },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: "Failed to generate eBooks" },
      { status: 500 }
    );
  }
}
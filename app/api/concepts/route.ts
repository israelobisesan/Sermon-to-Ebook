import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { generateConcepts } from '@/lib/openrouter';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { sermonId } = await request.json();

    if (!sermonId) {
      return NextResponse.json({ error: 'sermonId is required' }, { status: 400 });
    }

    const sermon = await prisma.sermon.findFirst({
      where: {
        id: sermonId,
        userId: (session.user as any).id,
      },
    });

    if (!sermon || !sermon.transcription) {
      return NextResponse.json(
        { error: 'Sermon or transcription not found' },
        { status: 404 }
      );
    }

    // Prevent duplicate concept creation on retry
    const existingConcepts = await prisma.concept.findMany({
      where: { sermonId },
      orderBy: { conceptNumber: 'asc' },
    });

    if (existingConcepts.length > 0) {
      return NextResponse.json({
        success: true,
        concepts: existingConcepts,
        message: 'Concepts already exist',
      });
    }

    // Update status
    await prisma.sermon.update({
      where: { id: sermonId },
      data: { status: 'analyzing' },
    });

    // Generate 3 concepts
    const concepts = await generateConcepts(sermon.transcription);

    if (!Array.isArray(concepts) || concepts.length === 0) {
      throw new Error('No concepts returned from AI');
    }

    // Save concepts to database
    const createdConcepts = await Promise.all(
      concepts.map((concept, index) =>
        prisma.concept.create({
          data: {
            sermonId,
            conceptNumber: index + 1,
            title: concept.title,
            description: concept.description,
            targetAudience: concept.targetAudience,
          },
        })
      )
    );

    // Update sermon status
    await prisma.sermon.update({
      where: { id: sermonId },
      data: { status: 'concepts_ready' },
    });

    return NextResponse.json({
      success: true,
      concepts: createdConcepts,
    });
  } catch (error: any) {
    console.error('Concept generation error:', error);

    // Reset status so user can retry
    try {
      const cloned = request.clone();
      const body = await cloned.json().catch(() => null);
      const sermonId = body?.sermonId;

      if (sermonId) {
        await prisma.sermon.update({
          where: { id: sermonId },
          data: { status: 'transcribed' },
        });
      }
    } catch {}

    return NextResponse.json(
      { error: error?.message || 'Failed to generate concepts' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const sermonId = searchParams.get('sermonId');

    if (!sermonId) {
      return NextResponse.json({ error: 'Sermon ID required' }, { status: 400 });
    }

    const concepts = await prisma.concept.findMany({
      where: { sermonId },
      orderBy: { conceptNumber: 'asc' },
    });

    return NextResponse.json({ concepts });
  } catch (error: any) {
    console.error('Concept fetch error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch concepts' },
      { status: 500 }
    );
  }
}
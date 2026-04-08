import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import path from 'path';
import fs from 'fs';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const ebookId = params.id;

    // Find ebook
    const ebook = await prisma.ebook.findFirst({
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
      return NextResponse.json({ error: 'Ebook not found' }, { status: 404 });
    }

    // Verify ownership
    if (ebook.concept.sermon.userId !== (session.user as any).id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Check if file exists
    const filepath = path.join(process.cwd(), 'public', ebook.fileUrl);

    if (!fs.existsSync(filepath)) {
      return NextResponse.json(
        { error: 'File not found on disk' },
        { status: 404 }
      );
    }

    // Return file info for download
    return NextResponse.json({
      success: true,
      url: ebook.fileUrl,
      filename: ebook.fileName,
    });

  } catch (error: any) {
    console.error('Ebook download error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve ebook' },
      { status: 500 }
    );
  }
}
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { prisma } from '@/lib/prisma';
import { Document, Packer, Paragraph, HeadingLevel, TextRun } from 'docx';
import { writeFile } from 'fs/promises';
import path from 'path';
import fs from 'fs';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const sermonId = searchParams.get('sermonId');

    if (!sermonId) {
      return NextResponse.json({ error: 'sermonId required' }, { status: 400 });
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

    // Create .docx file
    const doc = new Document({
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              text: sermon.title || 'Sermon Transcription',
              heading: HeadingLevel.HEADING_1,
              spacing: { after: 400 },
            }),
            new Paragraph({
              text: `Created: ${sermon.createdAt.toLocaleDateString()}`,
              spacing: { after: 200 },
            }),
            new Paragraph({
              text: '',
              spacing: { after: 400 },
            }),
            // Split transcription into paragraphs
            ...sermon.transcription.split('\n\n').map(
              (paragraph) =>
                new Paragraph({
                  children: [new TextRun(paragraph)],
                  spacing: { after: 200 },
                })
            ),
          ],
        },
      ],
    });

    
    // Generate buffer
    const buffer = await Packer.toBuffer(doc);

    // Create filename
    const sanitizedTitle = (sermon.title || 'transcription')
      .replace(/[^a-z0-9]/gi, '_')
      .toLowerCase();
    const filename = `${Date.now()}_${sanitizedTitle}_transcription.docx`;

    // Option 1: You can still save it to your server folder if you want
    const filepath = path.join(process.cwd(), 'public', 'uploads', 'outputs', filename);
    const dir = path.dirname(filepath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    await writeFile(filepath, buffer);

    // Option 2 (The Fix): Return the buffer DIRECTLY as a downloadable .docx file
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        // This tells the browser it is a Word Document (.docx)
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        // This forces the browser to download it instead of opening it, and gives it the correct filename
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });

  } catch (error) {
    console.error('Download error:', error);
    return NextResponse.json({ error: 'Failed to download transcription' }, { status: 500 });
  }
}
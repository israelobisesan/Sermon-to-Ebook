import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/route';
import { writeFile } from 'fs/promises';
import { join } from 'path';
import { prisma } from '@/lib/prisma';
import { generateUniqueFilename, isValidAudioFile } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    // Validate file type
    if (!isValidAudioFile(file.name)) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload MP3, WAV, M4A, or AAC files.' },
        { status: 400 }
      );
    }

    // Validate file size (500MB max)
    const maxSize = 500 * 1024 * 1024; // 500MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 500MB.' },
        { status: 400 }
      );
    }

    // Generate unique filename
    const filename = generateUniqueFilename(file.name);
    
    // Convert file to buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Ensure directory exists and save file
    const uploadDir = join(process.cwd(), 'public', 'uploads', 'audio');
    const filepath = join(uploadDir, filename);
    
    await writeFile(filepath, buffer);
    
    // Create sermon record in database
    const sermon = await prisma.sermon.create({
      data: {
        userId: (session.user as any).id,
        audioUrl: `/uploads/audio/${filename}`,
        audioFileSize: file.size,
        status: 'uploaded',
      }
    });

    return NextResponse.json({
      success: true,
      sermonId: sermon.id,
      message: 'File uploaded successfully',
    });
    
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Upload failed. Please try again.' },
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
    const sermonId = searchParams.get('id');

    if (!sermonId) {
      return NextResponse.json({ error: 'Sermon ID required' }, { status: 400 });
    }

    const sermon = await prisma.sermon.findFirst({
      where: {
        id: sermonId,
        userId: (session.user as any).id,
      },
    });

    if (!sermon) {
      return NextResponse.json({ error: 'Sermon not found' }, { status: 404 });
    }

    return NextResponse.json({
      sermon: {
        id: sermon.id,
        status: sermon.status,
        createdAt: sermon.createdAt,
      },
    });
  } catch (error) {
    console.error('Status check error:', error);
    return NextResponse.json(
      { error: 'Failed to check status' },
      { status: 500 }
    );
  }
}
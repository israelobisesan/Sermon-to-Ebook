// /app/api/transcribe/route.ts
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { prisma } from "@/lib/prisma";
import fs from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { sermonId } = await req.json();
    if (!sermonId) {
      return NextResponse.json({ error: "sermonId is required" }, { status: 400 });
    }

    const sermon = await prisma.sermon.findFirst({
      where: { id: sermonId, userId: (session.user as any).id },
    });
    // Prevent re-transcribing if already done
    if (sermon?.transcription?.trim()) {
      return NextResponse.json({
        success: true,
        message: "Already transcribed",
        skipped: true,
      });
    }

    if (!sermon?.audioUrl) {
      return NextResponse.json({ error: "Sermon or audio file not found" }, { status: 404 });
    }

    const GROQ_API_KEY = process.env.GROQ_API_KEY;
    if (!GROQ_API_KEY) {
      return NextResponse.json({ error: "GROQ_API_KEY not set in .env" }, { status: 500 });
    }

    // Update status
    await prisma.sermon.update({
      where: { id: sermonId },
      data: { status: "transcribing" },
    });

    const audioPath = path.join(process.cwd(), "public", sermon.audioUrl);
    if (!fs.existsSync(audioPath)) {
      throw new Error("Audio file does not exist on disk");
    }

    const fileSize = fs.statSync(audioPath).size;
    console.log("Audio file:", audioPath);
    console.log("File size:", (fileSize / 1024 / 1024).toFixed(2), "MB");

    // Groq limit (keep your check)
    const maxSize = 25 * 1024 * 1024;
    if (fileSize > maxSize) {
      return NextResponse.json(
        { error: "Audio file too large. Groq supports max 25MB. Compress audio or use Deepgram fallback." },
        { status: 400 }
      );
    }

    const startTime = Date.now();

    // ✅ Read file as Buffer (no stream)
    const audioBuffer = fs.readFileSync(audioPath);

    // ✅ Use native FormData + Blob
    const form = new FormData();
    const filename = path.basename(audioPath);

    // Node 18+ supports Blob globally
    const blob = new Blob([audioBuffer], { type: "audio/mpeg" });

    // IMPORTANT: include filename as 3rd arg
    form.append("file", blob, filename);
    form.append("model", "whisper-large-v3-turbo");
    form.append("response_format", "json");
    form.append("temperature", "0");
    form.append("language", "en");

    console.log("Sending to Groq Whisper API...");

    const response = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GROQ_API_KEY}`,
        // ✅ DO NOT set Content-Type manually; fetch will set correct boundary
      },
      body: form,
    });

    const processingTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log("Groq API response time:", processingTime, "seconds");

    const raw = await response.text();

    if (!response.ok) {
      console.error("Groq API error raw:", raw);
      throw new Error(`Groq API failed (${response.status}): ${raw}`);
    }

    const data = JSON.parse(raw);
    const transcription = data?.text?.trim();

    if (!transcription) throw new Error("Empty transcription returned from Groq");

    await prisma.sermon.update({
      where: { id: sermonId },
      data: { transcription, status: "transcribed" },
    });

    return NextResponse.json({
      success: true,
      message: "Transcription completed",
      length: transcription.length,
      processingTime: `${processingTime}s`,
    });
  } catch (error: any) {
    console.error("=== TRANSCRIPTION ERROR ===");
    console.error(error);
    console.error("===========================");

    return NextResponse.json(
      { error: error?.message || "Transcription failed" },
      { status: 500 }
    );
  }
}
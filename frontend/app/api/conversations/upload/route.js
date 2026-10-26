import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// POST /api/conversations/upload — Handle file upload, proxy to FastAPI for transcription
export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const conversationId = formData.get('conversationId');

    if (!file || !conversationId) {
      return NextResponse.json(
        { message: 'File and conversationId are required' },
        { status: 400 }
      );
    }

    // Update conversation status
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { status: 'transcribing' },
    });

    // Forward to FastAPI for transcription
    const fastApiUrl = process.env.NEXT_PUBLIC_FASTAPI_URL || 'http://localhost:8000';
    const proxyForm = new FormData();
    proxyForm.append('file', file);
    proxyForm.append('conversation_id', conversationId);

    try {
      const fastApiRes = await fetch(`${fastApiUrl}/api/transcribe`, {
        method: 'POST',
        body: proxyForm,
      });

      if (fastApiRes.ok) {
        const result = await fastApiRes.json();

        // Update conversation with transcription
        await prisma.conversation.update({
          where: { id: conversationId },
          data: {
            transcription: result.transcription,
            rawContent: result.transcription,
            durationSeconds: result.duration_seconds || null,
            status: 'pending', // ready for analysis
          },
        });

        return NextResponse.json({
          message: 'Transcription complete',
          transcription: result.transcription,
          duration: result.duration_seconds,
        });
      } else {
        const error = await fastApiRes.json().catch(() => ({}));
        throw new Error(error.detail || error.message || `Backend transcription failed (status ${fastApiRes.status})`);
      }
    } catch (fetchErr) {
      console.error('Transcription error:', fetchErr);
      await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          status: 'failed',
          sourceFile: file.name,
          errorMessage: fetchErr.message || 'Transcription service unavailable',
        },
      });

      return NextResponse.json({
        message: fetchErr.message || 'Transcription failed',
        error: fetchErr.message,
      }, { status: 500 });
    }
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ message: 'Upload failed: ' + error.message }, { status: 500 });
  }
}

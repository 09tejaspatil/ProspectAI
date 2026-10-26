import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/conversations — List conversations
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const prospectId = searchParams.get('prospectId');
    const channel = searchParams.get('channel');
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where = {};
    if (prospectId) where.prospectId = prospectId;
    if (channel) where.channel = channel;
    if (status) where.status = status;

    const conversations = await prisma.conversation.findMany({
      where,
      include: {
        prospect: { select: { id: true, name: true, company: true } },
        salesRep: { select: { id: true, name: true } },
        _count: { select: { evidences: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error('List conversations error:', error);
    return NextResponse.json({ message: 'Failed to list conversations' }, { status: 500 });
  }
}

// POST /api/conversations — Create conversation (text-based)
export async function POST(request) {
  try {
    const body = await request.json();
    const { prospectId, salesRepId, channel, title, rawContent, occurredAt } = body;

    if (!prospectId || !salesRepId || !channel || !title?.trim()) {
      return NextResponse.json(
        { message: 'Prospect, sales rep, channel, and title are required' },
        { status: 400 }
      );
    }

    const conversation = await prisma.conversation.create({
      data: {
        prospectId,
        salesRepId,
        channel,
        title: title.trim(),
        rawContent: rawContent || null,
        status: rawContent ? 'pending' : 'pending',
        occurredAt: occurredAt ? new Date(occurredAt) : new Date(),
      },
      include: {
        prospect: { select: { id: true, name: true } },
        salesRep: { select: { id: true, name: true } },
      },
    });

    // Update prospect's lastInteraction
    await prisma.prospect.update({
      where: { id: prospectId },
      data: { lastInteraction: new Date() },
    });

    return NextResponse.json(conversation, { status: 201 });
  } catch (error) {
    console.error('Create conversation error:', error);
    return NextResponse.json({ message: 'Failed to create conversation' }, { status: 500 });
  }
}

// DELETE /api/conversations?id=... — Delete conversation
export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url);
    let id = searchParams.get('id');

    if (!id) {
      try {
        const body = await request.json();
        id = body?.id;
      } catch {
        // no body
      }
    }

    if (!id) {
      return NextResponse.json({ message: 'Conversation ID is required' }, { status: 400 });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      select: { id: true, title: true },
    });

    if (!conversation) {
      return NextResponse.json({ message: 'Conversation not found' }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.evidence.deleteMany({ where: { conversationId: id } });
      await tx.memoryChange.deleteMany({ where: { conversationId: id } });
      await tx.conversation.delete({ where: { id } });
    });

    return NextResponse.json({
      success: true,
      message: `Conversation "${conversation.title}" deleted successfully`,
      id,
    });
  } catch (error) {
    console.error('Delete conversation error:', error);
    return NextResponse.json({ message: 'Failed to delete conversation: ' + error.message }, { status: 500 });
  }
}

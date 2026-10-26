import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/conversations/[id] — Fetch single conversation
export async function GET(request, { params }) {
  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    if (!id) {
      return NextResponse.json({ message: 'Conversation ID is required' }, { status: 400 });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        prospect: { select: { id: true, name: true, company: true } },
        salesRep: { select: { id: true, name: true } },
        evidences: {
          include: {
            fact: true,
          },
        },
        memoryChanges: true,
      },
    });

    if (!conversation) {
      return NextResponse.json({ message: 'Conversation not found' }, { status: 404 });
    }

    return NextResponse.json({ conversation });
  } catch (error) {
    console.error('Get conversation error:', error);
    return NextResponse.json({ message: 'Failed to retrieve conversation' }, { status: 500 });
  }
}

// DELETE /api/conversations/[id] — Delete conversation and linked records
export async function DELETE(request, { params }) {
  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;

    if (!id) {
      return NextResponse.json({ message: 'Conversation ID is required' }, { status: 400 });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      select: { id: true, prospectId: true, title: true },
    });

    if (!conversation) {
      return NextResponse.json({ message: 'Conversation not found' }, { status: 404 });
    }

    // Safely delete associated evidence, memory changes, and the conversation in a transaction
    await prisma.$transaction(async (tx) => {
      await tx.evidence.deleteMany({
        where: { conversationId: id },
      });
      await tx.memoryChange.deleteMany({
        where: { conversationId: id },
      });
      await tx.conversation.delete({
        where: { id },
      });
    });

    return NextResponse.json({
      success: true,
      message: `Conversation "${conversation.title}" deleted successfully`,
      id,
    });
  } catch (error) {
    console.error('Delete conversation error:', error);
    return NextResponse.json(
      { message: 'Failed to delete conversation: ' + error.message },
      { status: 500 }
    );
  }
}

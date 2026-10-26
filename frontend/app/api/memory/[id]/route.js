import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// PATCH /api/memory/[id] — Update fact status, resolution, or confidence
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status, resolution, confidence, content, reason, conversationId } = body;

    const existingFact = await prisma.memoryFact.findUnique({
      where: { id },
    });

    if (!existingFact) {
      return NextResponse.json({ message: 'Memory fact not found' }, { status: 404 });
    }

    const updatedFact = await prisma.memoryFact.update({
      where: { id },
      data: {
        ...(status && { status }),
        ...(resolution !== undefined && { resolution }),
        ...(confidence !== undefined && { confidence: parseInt(confidence) }),
        ...(content && { content }),
        lastUpdatedAt: new Date(),
      },
    });

    // Record audit trail in MemoryChange
    if (conversationId || status !== existingFact.status || content !== existingFact.content) {
      // Find a conversation to associate if not passed
      let assocConvId = conversationId;
      if (!assocConvId) {
        const firstConv = await prisma.conversation.findFirst({
          where: { prospectId: existingFact.prospectId },
          orderBy: { createdAt: 'desc' },
        });
        assocConvId = firstConv?.id;
      }

      if (assocConvId) {
        await prisma.memoryChange.create({
          data: {
            factId: id,
            conversationId: assocConvId,
            changeType: status === 'resolved' ? 'resolved' : 'updated',
            previousValue: existingFact.content,
            newValue: content || existingFact.content,
            previousStatus: existingFact.status,
            newStatus: status || existingFact.status,
            reason: reason || (status === 'resolved' ? 'Manually resolved by sales representative' : 'Updated fact details'),
          },
        });
      }
    }

    return NextResponse.json(updatedFact);
  } catch (error) {
    console.error('Update fact error:', error);
    return NextResponse.json({ message: 'Failed to update fact: ' + error.message }, { status: 500 });
  }
}

// DELETE /api/memory/[id] — Delete a memory fact
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    await prisma.memoryFact.delete({ where: { id } });
    return NextResponse.json({ message: 'Memory fact deleted successfully' });
  } catch (error) {
    console.error('Delete fact error:', error);
    return NextResponse.json({ message: 'Failed to delete fact: ' + error.message }, { status: 500 });
  }
}

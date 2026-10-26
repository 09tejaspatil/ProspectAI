import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/prospects/[id]/timeline — Complete chronological audit trail & evidence history
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    // Fetch all memory changes for this prospect
    const changes = await prisma.memoryChange.findMany({
      where: {
        fact: {
          prospectId: id,
        },
      },
      include: {
        fact: {
          select: {
            id: true,
            category: true,
            subcategory: true,
            content: true,
            status: true,
            confidence: true,
          },
        },
        conversation: {
          select: {
            id: true,
            title: true,
            channel: true,
            occurredAt: true,
            salesRep: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Also fetch all evidence linked to this prospect
    const evidences = await prisma.evidence.findMany({
      where: {
        fact: {
          prospectId: id,
        },
      },
      include: {
        fact: {
          select: {
            id: true,
            category: true,
            content: true,
          },
        },
        conversation: {
          select: {
            id: true,
            title: true,
            channel: true,
            occurredAt: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      prospectId: id,
      totalChanges: changes.length,
      totalEvidences: evidences.length,
      changes,
      evidences,
    });
  } catch (error) {
    console.error('Timeline error:', error);
    return NextResponse.json({ message: 'Failed to get timeline: ' + error.message }, { status: 500 });
  }
}

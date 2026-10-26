import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/prospects/[id] — Get prospect detail with memory
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    const prospect = await prisma.prospect.findUnique({
      where: { id },
      include: {
        organization: { select: { name: true } },
        conversations: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            salesRep: { select: { name: true } },
          },
        },
        memoryFacts: {
          orderBy: { lastUpdatedAt: 'desc' },
          include: {
            evidences: {
              orderBy: { createdAt: 'desc' },
              include: {
                conversation: {
                  select: { id: true, title: true, channel: true, occurredAt: true },
                },
              },
            },
            memoryChanges: {
              orderBy: { createdAt: 'desc' },
              take: 5,
            },
          },
        },
        _count: {
          select: {
            conversations: true,
            memoryFacts: true,
          },
        },
      },
    });

    if (!prospect) {
      return NextResponse.json({ message: 'Prospect not found' }, { status: 404 });
    }

    return NextResponse.json(prospect);
  } catch (error) {
    console.error('Get prospect error:', error);
    return NextResponse.json({ message: 'Failed to get prospect' }, { status: 500 });
  }
}

// PUT /api/prospects/[id] — Update prospect
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { name, company, title, email, phone, status } = body;

    const prospect = await prisma.prospect.update({
      where: { id },
      data: {
        ...(name && { name: name.trim() }),
        ...(company !== undefined && { company: company?.trim() || null }),
        ...(title !== undefined && { title: title?.trim() || null }),
        ...(email !== undefined && { email: email?.trim() || null }),
        ...(phone !== undefined && { phone: phone?.trim() || null }),
        ...(status && { status }),
      },
      include: {
        organization: { select: { name: true } },
        _count: {
          select: {
            conversations: true,
            memoryFacts: true,
          },
        },
      },
    });

    return NextResponse.json(prospect);
  } catch (error) {
    console.error('Update prospect error:', error);
    return NextResponse.json({ message: 'Failed to update prospect' }, { status: 500 });
  }
}

// DELETE /api/prospects/[id]
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    await prisma.prospect.delete({ where: { id } });
    return NextResponse.json({ message: 'Prospect deleted' });
  } catch (error) {
    console.error('Delete prospect error:', error);
    return NextResponse.json({ message: 'Failed to delete prospect' }, { status: 500 });
  }
}

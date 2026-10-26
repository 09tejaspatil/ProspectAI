import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/sales-reps — List all sales reps
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const orgId = searchParams.get('orgId');

    const where = orgId ? { orgId } : {};

    const salesReps = await prisma.salesRep.findMany({
      where,
      include: {
        organization: { select: { name: true } },
        _count: { select: { conversations: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ salesReps });
  } catch (error) {
    console.error('List sales reps error:', error);
    return NextResponse.json({ message: 'Failed to list sales reps' }, { status: 500 });
  }
}

// POST /api/sales-reps — Create sales rep
export async function POST(request) {
  try {
    const body = await request.json();
    const { orgId, name, email, role } = body;

    if (!orgId || !name?.trim() || !email?.trim()) {
      return NextResponse.json(
        { message: 'Organization, name, and email are required' },
        { status: 400 }
      );
    }

    const salesRep = await prisma.salesRep.create({
      data: {
        orgId,
        name: name.trim(),
        email: email.trim(),
        role: role?.trim() || 'Sales Representative',
      },
      include: {
        organization: { select: { name: true } },
      },
    });

    return NextResponse.json(salesRep, { status: 201 });
  } catch (error) {
    console.error('Create sales rep error:', error);
    return NextResponse.json({ message: 'Failed to create sales rep' }, { status: 500 });
  }
}

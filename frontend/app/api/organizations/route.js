import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/organizations — List all organizations
export async function GET() {
  try {
    const organizations = await prisma.organization.findMany({
      include: {
        _count: {
          select: {
            salesReps: true,
            prospects: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ organizations });
  } catch (error) {
    console.error('List organizations error:', error);
    return NextResponse.json({ message: 'Failed to list organizations' }, { status: 500 });
  }
}

// POST /api/organizations — Create organization
export async function POST(request) {
  try {
    const body = await request.json();
    const { name } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ message: 'Organization name is required' }, { status: 400 });
    }

    const organization = await prisma.organization.create({
      data: { name: name.trim() },
    });

    return NextResponse.json(organization, { status: 201 });
  } catch (error) {
    console.error('Create organization error:', error);
    return NextResponse.json({ message: 'Failed to create organization' }, { status: 500 });
  }
}

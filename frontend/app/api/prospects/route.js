import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/prospects — List prospects
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const orgId = searchParams.get('orgId');
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const limit = parseInt(searchParams.get('limit') || '50');

    const where = {};
    if (orgId) where.orgId = orgId;
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { company: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const prospects = await prisma.prospect.findMany({
      where,
      include: {
        organization: { select: { name: true } },
        _count: {
          select: {
            conversations: true,
            memoryFacts: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      take: limit,
    });

    return NextResponse.json({ prospects });
  } catch (error) {
    console.error('List prospects error:', error);
    return NextResponse.json({ message: 'Failed to list prospects' }, { status: 500 });
  }
}

// POST /api/prospects — Create prospect
export async function POST(request) {
  try {
    const body = await request.json();
    const { orgId, name, company, title, email, phone, status } = body;

    if (!orgId || !name?.trim()) {
      return NextResponse.json(
        { message: 'Organization and name are required' },
        { status: 400 }
      );
    }

    const prospect = await prisma.prospect.create({
      data: {
        orgId,
        name: name.trim(),
        company: company?.trim() || null,
        title: title?.trim() || null,
        email: email?.trim() || null,
        phone: phone?.trim() || null,
        status: status || 'active',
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

    return NextResponse.json(prospect, { status: 201 });
  } catch (error) {
    console.error('Create prospect error:', error);
    return NextResponse.json({ message: 'Failed to create prospect' }, { status: 500 });
  }
}

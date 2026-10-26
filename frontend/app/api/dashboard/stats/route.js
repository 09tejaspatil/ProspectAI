import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const [
      totalProspects,
      totalConversations,
      totalFacts,
      unresolvedIssues,
    ] = await Promise.all([
      prisma.prospect.count({ where: { status: 'active' } }),
      prisma.conversation.count(),
      prisma.memoryFact.count(),
      prisma.memoryFact.count({
        where: {
          status: 'active',
          category: { in: ['objection', 'risk', 'pain_point'] },
        },
      }),
    ]);

    return NextResponse.json({
      totalProspects,
      totalConversations,
      totalFacts,
      unresolvedIssues,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    return NextResponse.json(
      { message: 'Failed to load dashboard stats' },
      { status: 500 }
    );
  }
}

import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// GET /api/prospects/[id]/briefing — Generate or retrieve next-conversation briefing
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    const prospect = await prisma.prospect.findUnique({
      where: { id },
      include: {
        organization: { select: { name: true } },
        conversations: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            title: true,
            channel: true,
            occurredAt: true,
            status: true,
          },
        },
        memoryFacts: {
          orderBy: { lastUpdatedAt: 'desc' },
          include: {
            evidences: {
              take: 2,
              select: { quotation: true, sourceLocation: true, role: true },
            },
          },
        },
      },
    });

    if (!prospect) {
      return NextResponse.json({ message: 'Prospect not found' }, { status: 404 });
    }

    const fastApiUrl = process.env.NEXT_PUBLIC_FASTAPI_URL || 'http://localhost:8000';

    try {
      const briefingRes = await fetch(`${fastApiUrl}/api/briefing`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prospect_name: prospect.name,
          prospect_company: prospect.company,
          prospect_title: prospect.title,
          status: prospect.status,
          facts: prospect.memoryFacts.map(f => ({
            id: f.id,
            category: f.category,
            content: f.content,
            status: f.status,
            confidence: f.confidence,
            resolution: f.resolution,
            evidence: f.evidences?.[0]?.quotation || '',
          })),
          conversations_count: prospect.conversations.length,
        }),
      });

      if (briefingRes.ok) {
        const briefingData = await briefingRes.json();
        return NextResponse.json({
          ...briefingData,
          prospectId: id,
          prospectName: prospect.name,
          company: prospect.company,
          generatedAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.warn('FastAPI briefing call failed, generating heuristic fallback:', err.message);
    }

    // Heuristic synthesis fallback if backend microservice is offline
    const activeObjections = prospect.memoryFacts.filter(
      f => f.category === 'objection' && f.status === 'active'
    );
    const resolvedObjections = prospect.memoryFacts.filter(
      f => f.category === 'objection' && f.status === 'resolved'
    );
    const activeCommitments = prospect.memoryFacts.filter(
      f => f.category === 'commitment' && f.status === 'active'
    );
    const activeInterests = prospect.memoryFacts.filter(
      f => f.category === 'interest'
    );
    const activeRisks = prospect.memoryFacts.filter(
      f => f.category === 'risk' && f.status === 'active'
    );

    const healthScore = Math.max(
      30,
      Math.min(95, 80 + (resolvedObjections.length * 5) - (activeObjections.length * 10) - (activeRisks.length * 10))
    );

    const relationshipHealth =
      healthScore >= 75 ? 'strong' : healthScore >= 55 ? 'moderate' : 'at-risk';

    return NextResponse.json({
      prospectId: id,
      prospectName: prospect.name,
      company: prospect.company,
      generatedAt: new Date().toISOString(),
      executive_summary: `${prospect.name} (${prospect.title || 'Decision Maker'} at ${prospect.company || 'the account'}) has ${prospect.conversations.length} recorded interactions. Currently tracking ${prospect.memoryFacts.length} verified memory facts with ${activeObjections.length} open objection(s) and ${activeCommitments.length} pending commitment(s).`,
      relationship_health: relationshipHealth,
      health_score: healthScore,
      top_priorities: activeInterests.slice(0, 3).map(i => i.content) || ['Validate core technical workflows'],
      unresolved_objections: activeObjections.map(o => ({
        objection: o.content,
        evidence: o.evidences?.[0]?.quotation || 'Mentioned in prior interaction',
        recommended_handling: 'Acknowledge the constraint directly, reference architecture guardrails, and provide concrete customer benchmarks.',
      })),
      pending_commitments: activeCommitments.map(c => ({
        commitment: c.content,
        owner: 'Account Team / Prospect',
        deadline: 'Next scheduled touchpoint',
      })),
      suggested_talking_points: [
        ...(activeCommitments.length > 0 ? [`Review progress on: "${activeCommitments[0].content}"`] : []),
        ...(activeInterests.length > 0 ? [`Highlight live demo capabilities for: "${activeInterests[0].content}"`] : []),
        'Confirm upcoming decision milestones and stakeholder alignment',
      ],
      risk_factors: activeRisks.map(r => r.content),
      strategic_advice: activeObjections.length > 0
        ? 'Anchor the conversation around de-risking the open objections before pushing for final commercial terms.'
        : 'The relationship is progressing favorably. Focus on locking down pilot success metrics and contract milestones.',
    });
  } catch (error) {
    console.error('Briefing error:', error);
    return NextResponse.json({ message: 'Failed to generate briefing: ' + error.message }, { status: 500 });
  }
}

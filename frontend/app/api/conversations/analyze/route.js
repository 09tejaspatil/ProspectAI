import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

// POST /api/conversations/analyze — Send conversation to FastAPI for AI analysis
export async function POST(request) {
  try {
    const { conversationId } = await request.json();

    if (!conversationId) {
      return NextResponse.json({ message: 'conversationId is required' }, { status: 400 });
    }

    // Get conversation with content
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        prospect: {
          select: {
            id: true,
            name: true,
            company: true,
            memoryFacts: {
              where: { status: 'active' },
              select: { id: true, category: true, content: true },
            },
          },
        },
      },
    });

    if (!conversation) {
      return NextResponse.json({ message: 'Conversation not found' }, { status: 404 });
    }

    const content = conversation.rawContent || conversation.transcription;
    if (!content) {
      return NextResponse.json({ message: 'No conversation content to analyze' }, { status: 400 });
    }

    // Update status
    await prisma.conversation.update({
      where: { id: conversationId },
      data: { status: 'analyzing' },
    });

    // Call FastAPI analysis endpoint
    const fastApiUrl = process.env.NEXT_PUBLIC_FASTAPI_URL || 'http://localhost:8000';

    try {
      const analysisRes = await fetch(`${fastApiUrl}/api/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation_id: conversationId,
          prospect_id: conversation.prospectId,
          prospect_name: conversation.prospect.name,
          prospect_company: conversation.prospect.company,
          channel: conversation.channel,
          content: content,
          existing_facts: conversation.prospect.memoryFacts.map(f => ({
            id: f.id,
            category: f.category,
            content: f.content,
          })),
        }),
      });

      if (!analysisRes.ok) {
        const err = await analysisRes.json().catch(() => ({}));
        throw new Error(err.detail || 'Analysis failed');
      }

      const analysisResult = await analysisRes.json();

      // Save analysis result to conversation
      await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          analysisResult: JSON.stringify(analysisResult),
          status: 'completed',
          processedAt: new Date(),
        },
      });

      // Process extracted facts and create memory entries
      if (analysisResult.facts && analysisResult.facts.length > 0) {
        for (const fact of analysisResult.facts) {
          // Check for existing similar facts
          let existingFact = null;
          if (fact.existing_fact_id) {
            existingFact = await prisma.memoryFact.findUnique({
              where: { id: fact.existing_fact_id },
            });
          }

          if (existingFact) {
            // Update existing fact
            const updatedFact = await prisma.memoryFact.update({
              where: { id: existingFact.id },
              data: {
                content: fact.content || existingFact.content,
                confidence: fact.confidence || existingFact.confidence,
                status: fact.status || existingFact.status,
                lastUpdatedAt: new Date(),
                ...(fact.resolution ? { resolution: fact.resolution } : {}),
              },
            });

            // Create memory change record
            await prisma.memoryChange.create({
              data: {
                factId: existingFact.id,
                conversationId,
                changeType: fact.change_type || 'reaffirmed',
                previousValue: existingFact.content,
                newValue: fact.content || existingFact.content,
                previousStatus: existingFact.status,
                newStatus: fact.status || existingFact.status,
                reason: fact.reason || `Updated from ${conversation.channel} conversation`,
              },
            });

            // Create evidence
            if (fact.quotation) {
              await prisma.evidence.create({
                data: {
                  factId: existingFact.id,
                  conversationId,
                  quotation: fact.quotation,
                  sourceLocation: fact.source_location || null,
                  role: fact.evidence_role || 'supporting',
                },
              });
            }
          } else {
            // Create new fact
            const newFact = await prisma.memoryFact.create({
              data: {
                prospectId: conversation.prospectId,
                category: fact.category,
                subcategory: fact.subcategory || null,
                content: fact.content,
                status: fact.status || 'active',
                confidence: fact.confidence || 70,
              },
            });

            // Create memory change record
            await prisma.memoryChange.create({
              data: {
                factId: newFact.id,
                conversationId,
                changeType: 'created',
                newValue: fact.content,
                newStatus: 'active',
                reason: `Extracted from ${conversation.channel} conversation`,
              },
            });

            // Create evidence
            if (fact.quotation) {
              await prisma.evidence.create({
                data: {
                  factId: newFact.id,
                  conversationId,
                  quotation: fact.quotation,
                  sourceLocation: fact.source_location || null,
                  role: 'supporting',
                },
              });
            }
          }
        }
      }

      // Update prospect's lastInteraction
      await prisma.prospect.update({
        where: { id: conversation.prospectId },
        data: { lastInteraction: new Date() },
      });

      return NextResponse.json(analysisResult);
    } catch (fetchErr) {
      // FastAPI not available
      await prisma.conversation.update({
        where: { id: conversationId },
        data: {
          status: 'pending',
          errorMessage: 'Analysis service unavailable',
        },
      });

      return NextResponse.json({
        error: true,
        message: 'Analysis service unavailable. Make sure the FastAPI backend is running on port 8000.',
      }, { status: 503 });
    }
  } catch (error) {
    console.error('Analyze error:', error);
    return NextResponse.json({ message: 'Analysis failed: ' + error.message }, { status: 500 });
  }
}

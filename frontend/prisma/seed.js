import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clean existing records in correct relation order
  await prisma.evidence.deleteMany();
  await prisma.memoryChange.deleteMany();
  await prisma.memoryFact.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.prospect.deleteMany();
  await prisma.salesRep.deleteMany();
  await prisma.organization.deleteMany();

  // 1. Create Organization
  const org = await prisma.organization.create({
    data: {
      name: 'Apex Enterprise Technologies',
    },
  });
  console.log(`✅ Created Organization: ${org.name} (${org.id})`);

  // 2. Create Sales Representatives
  const rep1 = await prisma.salesRep.create({
    data: {
      orgId: org.id,
      name: 'Sarah Chen',
      email: 'sarah.chen@apextech.io',
      role: 'Senior Enterprise Account Executive',
    },
  });

  const rep2 = await prisma.salesRep.create({
    data: {
      orgId: org.id,
      name: 'Marcus Vance',
      email: 'marcus.vance@apextech.io',
      role: 'Strategic Sales Director',
    },
  });
  console.log(`✅ Created 2 Sales Reps: ${rep1.name}, ${rep2.name}`);

  // 3. Create Prospects
  // Prospect A: Alex Rivera (VP Engineering @ CloudScale Dynamics) — Rich multi-interaction history
  const alex = await prisma.prospect.create({
    data: {
      orgId: org.id,
      name: 'Alex Rivera',
      company: 'CloudScale Dynamics',
      title: 'VP of Engineering',
      email: 'alex.rivera@cloudscale.io',
      phone: '+1 (415) 890-2341',
      status: 'active',
      lastInteraction: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
    },
  });

  // Prospect B: Dr. Elena Rostova (Chief Technology Officer @ FinTech Global)
  const elena = await prisma.prospect.create({
    data: {
      orgId: org.id,
      name: 'Dr. Elena Rostova',
      company: 'FinTech Global',
      title: 'Chief Technology Officer',
      email: 'elena.rostova@fintechglobal.com',
      phone: '+1 (212) 555-0199',
      status: 'active',
      lastInteraction: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    },
  });

  // Prospect C: David Kim (Head of Operations @ Nexus Health)
  const david = await prisma.prospect.create({
    data: {
      orgId: org.id,
      name: 'David Kim',
      company: 'Nexus Health',
      title: 'Head of Operations',
      email: 'dkim@nexushealth.org',
      phone: '+1 (617) 555-0142',
      status: 'active',
      lastInteraction: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    },
  });
  console.log(`✅ Created 3 Prospects: ${alex.name}, ${elena.name}, ${david.name}`);

  // 4. Create Conversations for Alex Rivera (Multi-channel story)
  // Conversation 1: Initial Discovery Call (Call)
  const conv1Raw = `Sarah Chen: Hi Alex, thanks for taking the time today. I understand CloudScale is expanding its sales engineering team rapidly.
Alex Rivera: Thanks Sarah. Yes, we grew from 25 to 70 reps in the last two quarters. Our biggest bottleneck right now is that reps spend 45 minutes after every call re-typing notes into Salesforce, and half the critical technical nuances get lost when deals transition between SDRs and Account Executives.
Sarah Chen: That's a massive productivity drain. What happens when key customer objections aren't documented?
Alex Rivera: Exactly what you'd expect — prospects get asked the same security questions three times, which makes us look disorganized. We need a system that captures interactions automatically across our Zoom calls and Google Meet meetings, extracts the concrete facts, and maintains a persistent memory per prospect.
Sarah Chen: What are your key requirements around security and deployment?
Alex Rivera: We deal with SOC2 Type II compliance and European customers under GDPR. We cannot have sensitive prospect customer data stored without encryption at rest, and we'd prefer having an offline or private LLM fallback like Ollama for sensitive financial prospects.
Sarah Chen: Understood. What is your evaluation timeline?
Alex Rivera: We want to make a tooling decision before Q4 budget closes on November 15th. If your pilot works, we're looking at a 150-seat rollout.
Sarah Chen: Great. I'll send over our architecture whitepaper and SOC2 report by tomorrow afternoon.`;

  const conv1 = await prisma.conversation.create({
    data: {
      prospectId: alex.id,
      salesRepId: rep1.id,
      channel: 'call',
      title: 'Initial Discovery & Architecture Alignment Call',
      rawContent: conv1Raw,
      transcription: conv1Raw,
      status: 'completed',
      durationSeconds: 1420,
      occurredAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      processedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
      analysisResult: JSON.stringify({
        summary: 'Discovery call covering rapid 70-rep team growth. Primary pain point is 45 min manual note-taking per call and lost deal context across reps. Strict SOC2 and GDPR requirements with Q4 November 15 decision timeline.',
        sentiment: 'positive',
        key_topics: ['Rep productivity', 'Salesforce sync', 'SOC2 / GDPR compliance', 'Q4 decision timeline', '150-seat rollout'],
      }),
    },
  });

  // Conversation 2: Follow-up Technical Security Email (Email)
  const conv2Raw = `From: alex.rivera@cloudscale.io
To: sarah.chen@apextech.io
Date: Oct 8, 2026
Subject: Re: Apex Architecture Whitepaper & Security Review

Sarah,

I reviewed the architecture whitepaper with our Chief Information Security Officer (Marcus Brody). 
Marcus raised two specific concerns:
1. We currently have an enterprise agreement with Competitor Gong that runs until December 2026, so any migration must show at least a 3x speed improvement in processing and verifiable evidence tracing to justify breaking contract early or running dual systems.
2. We require data retention policies where customer audio recordings can be auto-purged after 90 days while preserving the structured memory facts permanently.

On the positive side, our team loved the evidence quotation feature. Being able to click any fact in a prospect profile and jump directly to the exact quote in the transcript is something Gong doesn't do cleanly.

Can we schedule a 30-minute meeting with Marcus Brody this Thursday at 2 PM PST to review the data purge policy and pricing?

Best,
Alex Rivera
VP of Engineering, CloudScale Dynamics`;

  const conv2 = await prisma.conversation.create({
    data: {
      prospectId: alex.id,
      salesRepId: rep1.id,
      channel: 'email',
      title: 'Re: Architecture Whitepaper & CISO Security Review',
      rawContent: conv2Raw,
      status: 'completed',
      occurredAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      processedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      analysisResult: JSON.stringify({
        summary: 'CISO review feedback. Objections raised regarding existing Gong contract through Dec 2026 and 90-day audio auto-purge requirement. Strong excitement for evidence quote verification. Requested follow-up meeting with CISO Marcus Brody.',
        sentiment: 'neutral',
        key_topics: ['Gong competition', 'Data retention / Auto-purge', 'Evidence quotation', 'CISO meeting'],
      }),
    },
  });

  // Conversation 3: Executive Meeting with CISO (Meeting)
  const conv3Raw = `Meeting Attendees: Sarah Chen (Apex), Alex Rivera (VP Eng), Marcus Brody (CISO CloudScale)
Date: Oct 10, 2026

Sarah Chen: Welcome everyone. Today we want to directly address the 90-day audio purge policy and compare our sub-second evidence retrieval to Gong.
Marcus Brody (CISO): Thanks Sarah. Our legal team's strict mandate is that raw audio and video files must not be retained past 90 days, but the sales team still needs the persistent memory profile to remain intact indefinitely.
Sarah Chen: That is natively supported in our platform. Raw media can be purged after 90 days on an automated schedule, while the extracted MemoryFacts, quotations, and change audit trails persist without degradation.
Marcus Brody: That satisfies our compliance requirement. That's a major relief.
Alex Rivera: That resolves our biggest blocker. What about the dual deployment with Gong?
Sarah Chen: We offer a seamless side-by-side transition pilot for 30 seats where your reps can use our fast Groq-powered intelligence without modifying your Gong phone telephony setup.
Alex Rivera: That works for us. I commit to finalizing the pilot agreement for 30 seats by Monday, October 17th. Marcus Brody will sign off on the data protection addendum.`;

  const conv3 = await prisma.conversation.create({
    data: {
      prospectId: alex.id,
      salesRepId: rep1.id,
      channel: 'meeting',
      title: 'Security Review & Pilot Agreement Alignment Meeting',
      rawContent: conv3Raw,
      transcription: conv3Raw,
      status: 'completed',
      durationSeconds: 1800,
      occurredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      processedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      analysisResult: JSON.stringify({
        summary: 'CISO Marcus Brody satisfied on 90-day audio purge with perpetual memory retention. Resolved data privacy blocker. Alex committed to 30-seat pilot agreement by October 17 with CISO signing DPA.',
        sentiment: 'positive',
        key_topics: ['90-day audio purge resolved', '30-seat pilot', 'Gong dual-run', 'Oct 17 contract deadline'],
      }),
    },
  });

  // 5. Create Memory Facts, Evidence & Audit Trails for Alex Rivera
  // Fact 1: Pain Point — Rep note taking
  const fact1 = await prisma.memoryFact.create({
    data: {
      prospectId: alex.id,
      category: 'pain_point',
      subcategory: 'Productivity Bottleneck',
      content: 'Sales reps spend 45 minutes after every call manually re-typing notes into Salesforce',
      status: 'active',
      confidence: 95,
      firstSeenAt: conv1.occurredAt,
      lastUpdatedAt: conv1.occurredAt,
    },
  });
  await prisma.evidence.create({
    data: {
      factId: fact1.id,
      conversationId: conv1.id,
      quotation: 'Our biggest bottleneck right now is that reps spend 45 minutes after every call re-typing notes into Salesforce',
      sourceLocation: 'timestamp 03:15 / paragraph 2',
      role: 'supporting',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: fact1.id,
      conversationId: conv1.id,
      changeType: 'created',
      newValue: fact1.content,
      newStatus: 'active',
      reason: 'Extracted from discovery call',
    },
  });

  // Fact 2: Interest — Evidence quotes
  const fact2 = await prisma.memoryFact.create({
    data: {
      prospectId: alex.id,
      category: 'interest',
      subcategory: 'Feature Evaluation',
      content: 'Highly impressed by evidence-backed quotation linking from memory profile to raw transcript',
      status: 'active',
      confidence: 90,
      firstSeenAt: conv2.occurredAt,
      lastUpdatedAt: conv2.occurredAt,
    },
  });
  await prisma.evidence.create({
    data: {
      factId: fact2.id,
      conversationId: conv2.id,
      quotation: 'On the positive side, our team loved the evidence quotation feature. Being able to click any fact in a prospect profile and jump directly to the exact quote in the transcript is something Gong doesn\'t do cleanly.',
      sourceLocation: 'email body paragraph 3',
      role: 'supporting',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: fact2.id,
      conversationId: conv2.id,
      changeType: 'created',
      newValue: fact2.content,
      newStatus: 'active',
      reason: 'Expressed in follow-up email after whitepaper review',
    },
  });

  // Fact 3: Objection (Resolved!) — 90-day audio auto-purge
  const fact3 = await prisma.memoryFact.create({
    data: {
      prospectId: alex.id,
      category: 'objection',
      subcategory: 'Compliance & Data Retention',
      content: 'Mandatory 90-day raw audio auto-purge while preserving structured memory facts',
      status: 'resolved',
      confidence: 95,
      resolution: 'Apex demonstrated automated 90-day audio purge schedule with permanent decoupled memory retention. CISO Marcus Brody approved.',
      firstSeenAt: conv2.occurredAt,
      lastUpdatedAt: conv3.occurredAt,
    },
  });
  await prisma.evidence.create({
    data: {
      factId: fact3.id,
      conversationId: conv2.id,
      quotation: 'We require data retention policies where customer audio recordings can be auto-purged after 90 days while preserving the structured memory facts permanently.',
      sourceLocation: 'email body paragraph 2',
      role: 'supporting',
    },
  });
  await prisma.evidence.create({
    data: {
      factId: fact3.id,
      conversationId: conv3.id,
      quotation: 'That satisfies our compliance requirement. That\'s a major relief.',
      sourceLocation: 'meeting discussion minute 12',
      role: 'resolving',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: fact3.id,
      conversationId: conv2.id,
      changeType: 'created',
      newValue: fact3.content,
      newStatus: 'active',
      reason: 'CISO raised compliance requirement',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: fact3.id,
      conversationId: conv3.id,
      changeType: 'resolved',
      previousStatus: 'active',
      newStatus: 'resolved',
      reason: 'Automated 90-day purge with permanent fact persistence demonstrated and signed off by CISO',
    },
  });

  // Fact 4: Risk — Existing Gong contract through Dec 2026
  const fact4 = await prisma.memoryFact.create({
    data: {
      prospectId: alex.id,
      category: 'risk',
      subcategory: 'Competitor Lock-in',
      content: 'CloudScale has an active enterprise agreement with Gong through December 2026',
      status: 'active',
      confidence: 88,
      firstSeenAt: conv2.occurredAt,
      lastUpdatedAt: conv3.occurredAt,
    },
  });
  await prisma.evidence.create({
    data: {
      factId: fact4.id,
      conversationId: conv2.id,
      quotation: 'We currently have an enterprise agreement with Competitor Gong that runs until December 2026, so any migration must show at least a 3x speed improvement',
      sourceLocation: 'email body paragraph 1',
      role: 'supporting',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: fact4.id,
      conversationId: conv2.id,
      changeType: 'created',
      newValue: fact4.content,
      newStatus: 'active',
      reason: 'Competitor agreement disclosed',
    },
  });

  // Fact 5: Commitment — 30-seat pilot agreement by October 17th
  const fact5 = await prisma.memoryFact.create({
    data: {
      prospectId: alex.id,
      category: 'commitment',
      subcategory: 'Contract Milestone',
      content: 'Alex Rivera committed to finalizing 30-seat pilot agreement by Monday, October 17th',
      status: 'active',
      confidence: 95,
      firstSeenAt: conv3.occurredAt,
      lastUpdatedAt: conv3.occurredAt,
    },
  });
  await prisma.evidence.create({
    data: {
      factId: fact5.id,
      conversationId: conv3.id,
      quotation: 'I commit to finalizing the pilot agreement for 30 seats by Monday, October 17th. Marcus Brody will sign off on the data protection addendum.',
      sourceLocation: 'meeting closing remarks minute 28',
      role: 'supporting',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: fact5.id,
      conversationId: conv3.id,
      changeType: 'created',
      newValue: fact5.content,
      newStatus: 'active',
      reason: 'Explicit agreement confirmed at end of security alignment meeting',
    },
  });

  // Fact 6: Decision Process — Decision makers and budget deadline
  const fact6 = await prisma.memoryFact.create({
    data: {
      prospectId: alex.id,
      category: 'decision_process',
      subcategory: 'Stakeholder Hierarchy',
      content: 'Decision makers are Alex Rivera (VP Eng), Marcus Brody (CISO - Security Sign-off), and target budget approval before Nov 15th Q4 close',
      status: 'active',
      confidence: 92,
      firstSeenAt: conv1.occurredAt,
      lastUpdatedAt: conv3.occurredAt,
    },
  });
  await prisma.evidence.create({
    data: {
      factId: fact6.id,
      conversationId: conv1.id,
      quotation: 'We want to make a tooling decision before Q4 budget closes on November 15th. If your pilot works, we\'re looking at a 150-seat rollout.',
      sourceLocation: 'call timestamp 18:40',
      role: 'supporting',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: fact6.id,
      conversationId: conv1.id,
      changeType: 'created',
      newValue: fact6.content,
      newStatus: 'active',
      reason: 'Timeline and decision scope mapped in discovery call',
    },
  });

  // Fact 7: Preference — Private/Offline fallback
  const fact7 = await prisma.memoryFact.create({
    data: {
      prospectId: alex.id,
      category: 'preference',
      subcategory: 'LLM Architecture',
      content: 'Prefers private/offline LLM fallback via Ollama for sensitive financial and tier-1 enterprise prospect data',
      status: 'active',
      confidence: 85,
      firstSeenAt: conv1.occurredAt,
      lastUpdatedAt: conv1.occurredAt,
    },
  });
  await prisma.evidence.create({
    data: {
      factId: fact7.id,
      conversationId: conv1.id,
      quotation: 'we\'d prefer having an offline or private LLM fallback like Ollama for sensitive financial prospects.',
      sourceLocation: 'call timestamp 14:10',
      role: 'supporting',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: fact7.id,
      conversationId: conv1.id,
      changeType: 'created',
      newValue: fact7.content,
      newStatus: 'active',
      reason: 'Stated technical preference during security discussion',
    },
  });

  // 6. Create realistic seed conversations for Dr. Elena Rostova
  const elenaConvRaw = `Marcus Vance: Dr. Rostova, thank you for connecting. I saw FinTech Global just closed your Series C round.
Elena Rostova: Thank you Marcus. We are scaling our cross-border payments desk. Our compliance and fraud audit team reviews over 400 institutional customer conversations a month, and our current transcript tools hallucinate details that cause false positives in compliance checks.
Marcus Vance: How do you currently verify citations when an auditor asks for proof?
Elena Rostova: It is completely manual. Analysts spend an average of 4 hours per audit finding the exact sentence in a 90-minute audio call. We cannot accept any memory system where claims lack direct character-level quotation or timestamped evidence.
Marcus Vance: Every single fact in our prospect memory engine attaches the verbatim quote and source timestamp, with confidence scoring.
Elena Rostova: That is exactly what we need for our New York DFS regulatory filings. Can you demonstrate a live ingest of a noisy trader call recording?
Marcus Vance: Absolutely. I will prepare a live benchmark with multi-speaker diarization by Wednesday.`;

  const elenaConv = await prisma.conversation.create({
    data: {
      prospectId: elena.id,
      salesRepId: rep2.id,
      channel: 'call',
      title: 'Regulatory Compliance & Trader Audit Intelligence Call',
      rawContent: elenaConvRaw,
      transcription: elenaConvRaw,
      status: 'completed',
      durationSeconds: 1560,
      occurredAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      processedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      analysisResult: JSON.stringify({
        summary: 'Institutional fintech conversation audit requirements for NY DFS regulatory compliance. Extreme sensitivity to hallucinated facts. Mandatory verifiable quotations and speaker diarization.',
        sentiment: 'positive',
        key_topics: ['Regulatory compliance', 'No hallucinations', 'Evidence citations', 'Trader call diarization'],
      }),
    },
  });

  const elenaFact1 = await prisma.memoryFact.create({
    data: {
      prospectId: elena.id,
      category: 'pain_point',
      subcategory: 'Compliance Audit Cost',
      content: 'Compliance analysts spend 4 hours per audit manually searching 90-minute call recordings for proof sentences',
      status: 'active',
      confidence: 96,
      firstSeenAt: elenaConv.occurredAt,
      lastUpdatedAt: elenaConv.occurredAt,
    },
  });
  await prisma.evidence.create({
    data: {
      factId: elenaFact1.id,
      conversationId: elenaConv.id,
      quotation: 'Analysts spend an average of 4 hours per audit finding the exact sentence in a 90-minute audio call.',
      sourceLocation: 'call timestamp 06:20',
      role: 'supporting',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: elenaFact1.id,
      conversationId: elenaConv.id,
      changeType: 'created',
      newValue: elenaFact1.content,
      newStatus: 'active',
      reason: 'Extracted from compliance intelligence discussion',
    },
  });

  const elenaFact2 = await prisma.memoryFact.create({
    data: {
      prospectId: elena.id,
      category: 'commitment',
      subcategory: 'Benchmark Deliverable',
      content: 'Marcus Vance committed to delivering a noisy trader call benchmark with multi-speaker diarization by Wednesday',
      status: 'active',
      confidence: 90,
      firstSeenAt: elenaConv.occurredAt,
      lastUpdatedAt: elenaConv.occurredAt,
    },
  });
  await prisma.evidence.create({
    data: {
      factId: elenaFact2.id,
      conversationId: elenaConv.id,
      quotation: 'I will prepare a live benchmark with multi-speaker diarization by Wednesday.',
      sourceLocation: 'call timestamp 22:15',
      role: 'supporting',
    },
  });
  await prisma.memoryChange.create({
    data: {
      factId: elenaFact2.id,
      conversationId: elenaConv.id,
      changeType: 'created',
      newValue: elenaFact2.content,
      newStatus: 'active',
      reason: 'Sales rep benchmark commitment recorded',
    },
  });

  console.log('✅ Database successfully seeded with rich realistic prospect memories, conversations, evidence, and audit trails!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

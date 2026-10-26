'use client';

import { useState, useEffect, use, Suspense } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Brain,
  MessageSquare,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  Quote,
  Clock,
  Building2,
  Mail,
  Phone,
  User,
  AlertTriangle,
  CheckCircle,
  X,
  ExternalLink,
  Shield,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
  Calendar,
  Layers,
  History,
  TrendingUp,
  FileText,
  Target,
  ArrowRight,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import {
  timeAgo,
  formatDate,
  formatDateTime,
  getInitials,
  getAvatarColor,
  CATEGORIES,
  CHANNELS,
  STATUSES,
  PROSPECT_STATUSES,
  getConfidenceLevel,
  truncate,
} from '@/lib/utils';

function ProspectDetailContent({ params }) {
  const resolvedParams = use(params);
  const { id } = resolvedParams;
  const toast = useToast();

  const [prospect, setProspect] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('memory');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterFactStatus, setFilterFactStatus] = useState('');
  const [expandedFacts, setExpandedFacts] = useState(new Set());
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});

  // Briefing state
  const [briefing, setBriefing] = useState(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [copiedBriefing, setCopiedBriefing] = useState(false);

  // Timeline state
  const [timelineData, setTimelineData] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  // Transcript modal state
  const [selectedConversation, setSelectedConversation] = useState(null);

  // Delete conversation modal state
  const [deletingConversation, setDeletingConversation] = useState(null);
  const [isDeletingConversation, setIsDeletingConversation] = useState(false);

  // Resolve fact modal
  const [resolvingFact, setResolvingFact] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');

  const handleDeleteConversation = async () => {
    if (!deletingConversation) return;
    setIsDeletingConversation(true);
    try {
      const res = await fetch(`/api/conversations/${deletingConversation.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        toast.success('Conversation Deleted', `"${deletingConversation.title}" was deleted.`);
        setProspect(prev => ({
          ...prev,
          conversations: (prev.conversations || []).filter(c => c.id !== deletingConversation.id),
        }));
        if (selectedConversation?.id === deletingConversation.id) {
          setSelectedConversation(null);
        }
        setDeletingConversation(null);
      } else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete conversation');
      }
    } catch (err) {
      toast.error('Delete Failed', err.message);
    } finally {
      setIsDeletingConversation(false);
    }
  };

  const loadProspect = async () => {
    try {
      const res = await fetch(`/api/prospects/${id}`);
      if (res.ok) {
        const data = await res.json();
        setProspect(data);
        setEditForm({
          name: data.name,
          company: data.company || '',
          title: data.title || '',
          email: data.email || '',
          phone: data.phone || '',
          status: data.status,
        });
      } else {
        toast.error('Error', 'Prospect not found');
      }
    } catch (err) {
      toast.error('Error', 'Failed to load prospect');
    } finally {
      setLoading(false);
    }
  };

  const loadBriefing = async () => {
    setBriefingLoading(true);
    try {
      const res = await fetch(`/api/prospects/${id}/briefing`);
      if (res.ok) {
        const data = await res.json();
        setBriefing(data);
      } else {
        toast.error('Error', 'Failed to generate briefing');
      }
    } catch (err) {
      toast.error('Error', 'Error fetching briefing');
    } finally {
      setBriefingLoading(false);
    }
  };

  const loadTimeline = async () => {
    setTimelineLoading(true);
    try {
      const res = await fetch(`/api/prospects/${id}/timeline`);
      if (res.ok) {
        const data = await res.json();
        setTimelineData(data.changes || []);
      }
    } catch (err) {
      toast.error('Error', 'Failed to load timeline');
    } finally {
      setTimelineLoading(false);
    }
  };

  useEffect(() => {
    loadProspect();
  }, [id]);

  useEffect(() => {
    if (activeTab === 'briefing' && !briefing) {
      loadBriefing();
    }
    if (activeTab === 'timeline' && timelineData.length === 0) {
      loadTimeline();
    }
  }, [activeTab, id]);

  const handleUpdate = async () => {
    try {
      const res = await fetch(`/api/prospects/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      });
      if (res.ok) {
        toast.success('Updated', 'Prospect profile updated');
        setEditing(false);
        loadProspect();
      }
    } catch (err) {
      toast.error('Error', 'Failed to update prospect');
    }
  };

  const handleResolveFact = async (e) => {
    e.preventDefault();
    if (!resolvingFact) return;

    try {
      const res = await fetch(`/api/memory/${resolvingFact.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'resolved',
          resolution: resolutionNote || 'Marked as resolved by sales rep',
          reason: resolutionNote || 'Objection/Concern addressed',
        }),
      });

      if (res.ok) {
        toast.success('Resolved', 'Fact marked as resolved');
        setResolvingFact(null);
        setResolutionNote('');
        loadProspect();
        if (briefing) loadBriefing();
      } else {
        toast.error('Error', 'Failed to resolve fact');
      }
    } catch (err) {
      toast.error('Error', 'Failed to resolve fact');
    }
  };

  const toggleFact = (factId) => {
    setExpandedFacts(prev => {
      const next = new Set(prev);
      if (next.has(factId)) next.delete(factId);
      else next.add(factId);
      return next;
    });
  };

  const copyBriefingToClipboard = () => {
    if (!briefing) return;
    const text = `PRE-MEETING BRIEFING: ${prospect?.name} (${prospect?.company || 'N/A'})
Health: ${briefing.relationship_health.toUpperCase()} (${briefing.health_score}/100)

EXECUTIVE SUMMARY:
${briefing.executive_summary}

TOP PRIORITIES:
${briefing.top_priorities.map(p => `• ${p}`).join('\n')}

UNRESOLVED OBJECTIONS:
${briefing.unresolved_objections.map(o => `• ${o.objection}\n  Script: ${o.recommended_handling}`).join('\n')}

PENDING COMMITMENTS:
${briefing.pending_commitments.map(c => `• ${c.commitment} (${c.owner})`).join('\n')}

SUGGESTED TALKING POINTS:
${briefing.suggested_talking_points.map(t => `• ${t}`).join('\n')}

STRATEGIC ADVICE:
${briefing.strategic_advice}`;

    navigator.clipboard.writeText(text);
    setCopiedBriefing(true);
    toast.success('Copied', 'Briefing copied to clipboard');
    setTimeout(() => setCopiedBriefing(false), 2000);
  };

  if (loading) {
    return (
      <div className="page-container" style={{ paddingTop: 'var(--space-8)' }}>
        <div className="skeleton" style={{ height: 32, width: 200, marginBottom: 24 }} />
        <div className="skeleton skeleton-card" style={{ height: 200, marginBottom: 24 }} />
        <div className="skeleton skeleton-card" style={{ height: 400 }} />
      </div>
    );
  }

  if (!prospect) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <User size={64} className="empty-state-icon" />
          <h2 className="empty-state-title">Prospect Not Found</h2>
          <Link href="/prospects" className="btn btn-primary">
            <ArrowLeft size={16} /> Back to Prospects
          </Link>
        </div>
      </div>
    );
  }

  const color = getAvatarColor(prospect.name);
  const facts = prospect.memoryFacts || [];
  const conversations = prospect.conversations || [];

  const filteredFacts = facts.filter(f => {
    if (filterCategory && f.category !== filterCategory) return false;
    if (filterFactStatus && f.status !== filterFactStatus) return false;
    return true;
  });

  const factsByCategory = {};
  filteredFacts.forEach(f => {
    if (!factsByCategory[f.category]) factsByCategory[f.category] = [];
    factsByCategory[f.category].push(f);
  });

  return (
    <>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-inner">
          <div className="page-header-left">
            <div className="page-breadcrumb">
              <Link href="/">Dashboard</Link>
              <span className="page-breadcrumb-sep">/</span>
              <Link href="/prospects">Prospects</Link>
              <span className="page-breadcrumb-sep">/</span>
              <span>{prospect.name}</span>
            </div>
            <div className="flex items-center gap-4">
              <div className={`avatar avatar-lg avatar-${color}`}>
                {getInitials(prospect.name)}
              </div>
              <div>
                <h1 className="page-title">{prospect.name}</h1>
                <div className="flex items-center gap-3 mt-1 flex-wrap">
                  {prospect.title && (
                    <span className="text-sm text-secondary">{prospect.title}</span>
                  )}
                  {prospect.company && (
                    <span className="flex items-center gap-1 text-sm text-secondary">
                      <Building2 size={13} /> {prospect.company}
                    </span>
                  )}
                  <span className={`badge badge-${PROSPECT_STATUSES[prospect.status]?.color || 'gray'} badge-dot`}>
                    {PROSPECT_STATUSES[prospect.status]?.label || prospect.status}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="page-header-actions">
            <button className="btn btn-secondary" onClick={() => setEditing(!editing)}>
              <Edit2 size={15} /> Edit Profile
            </button>
            <Link href={`/conversations/new?prospectId=${id}`} className="btn btn-primary">
              <Plus size={15} /> Add Conversation
            </Link>
          </div>
        </div>
      </div>

      <div className="page-container">
        {/* Quick Edit Profile Drawer */}
        {editing && (
          <div className="card mb-6 stagger-item" style={{ border: '1px solid var(--border-accent)' }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-lg">Edit Prospect Details</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}><X size={16} /></button>
            </div>
            <div className="grid-2 gap-4">
              <div className="form-group">
                <label className="label">Full Name</label>
                <input className="input" value={editForm.name} onChange={e => setEditForm({ ...editForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="label">Company</label>
                <input className="input" value={editForm.company} onChange={e => setEditForm({ ...editForm, company: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="label">Job Title</label>
                <input className="input" value={editForm.title} onChange={e => setEditForm({ ...editForm, title: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="label">Email</label>
                <input className="input" value={editForm.email} onChange={e => setEditForm({ ...editForm, email: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="label">Phone</label>
                <input className="input" value={editForm.phone} onChange={e => setEditForm({ ...editForm, phone: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="label">Status</label>
                <select className="input select" value={editForm.status} onChange={e => setEditForm({ ...editForm, status: e.target.value })}>
                  {Object.entries(PROSPECT_STATUSES).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-4">
              <button className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleUpdate}>Save Changes</button>
            </div>
          </div>
        )}

        {/* Top Intelligence Stats Grid */}
        <div className="grid-4 mb-6">
          <div className="stat-card purple stagger-item">
            <div className="stat-card-icon purple"><Brain size={18} /></div>
            <div className="stat-card-value">{facts.length}</div>
            <div className="stat-card-label">Memory Facts</div>
          </div>

          <div className="stat-card blue stagger-item">
            <div className="stat-card-icon blue"><MessageSquare size={18} /></div>
            <div className="stat-card-value">{conversations.length}</div>
            <div className="stat-card-label">Conversations</div>
          </div>

          <div className="stat-card green stagger-item">
            <div className="stat-card-icon green"><Shield size={18} /></div>
            <div className="stat-card-value">
              {facts.reduce((acc, f) => acc + (f.evidences?.length || 0), 0)}
            </div>
            <div className="stat-card-label">Verified Quotes</div>
          </div>

          <div className="stat-card amber stagger-item">
            <div className="stat-card-icon amber"><AlertTriangle size={18} /></div>
            <div className="stat-card-value">
              {facts.filter(f => f.status === 'active' && ['objection', 'risk', 'pain_point'].includes(f.category)).length}
            </div>
            <div className="stat-card-label">Open Objections & Risks</div>
          </div>
        </div>

        {/* 5 High-Impact Tabs */}
        <div className="flex items-center gap-2 mb-6" style={{
          borderBottom: '1px solid var(--border-default)',
          overflowX: 'auto',
        }}>
          {[
            { key: 'memory', label: 'Memory Profile', icon: Brain, badge: facts.length },
            { key: 'briefing', label: 'Next-Meeting Briefing', icon: Sparkles, highlight: true },
            { key: 'timeline', label: 'Change Timeline', icon: History },
            { key: 'conversations', label: 'Conversations', icon: MessageSquare, badge: conversations.length },
            { key: 'contact', label: 'Account Details', icon: User },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                className={`btn btn-ghost btn-sm ${isActive ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.key)}
                style={{
                  borderRadius: 0,
                  borderBottom: isActive ? '2px solid var(--accent-blue)' : '2px solid transparent',
                  color: isActive ? 'var(--accent-blue)' : 'var(--text-secondary)',
                  paddingBottom: 'var(--space-3)',
                  marginBottom: -1,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  whiteSpace: 'nowrap',
                }}
              >
                <Icon size={14} style={{ color: tab.highlight ? '#F59E0B' : undefined }} />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span className="badge badge-gray" style={{ fontSize: 10, padding: '1px 6px' }}>
                    {tab.badge}
                  </span>
                )}
                {tab.highlight && (
                  <span className="badge badge-amber" style={{ fontSize: 9, padding: '1px 5px' }}>
                    AI
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ─────────────────────────────────────────────────────────────
            TAB 1: MEMORY PROFILE
           ───────────────────────────────────────────────────────────── */}
        {activeTab === 'memory' && (
          <div>
            <div className="flex items-center gap-3 mb-6 flex-wrap">
              <select
                className="input select"
                style={{ width: 190 }}
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
              >
                <option value="">All Categories</option>
                {Object.entries(CATEGORIES).map(([key, val]) => (
                  <option key={key} value={key}>{val.icon} {val.label}</option>
                ))}
              </select>

              <select
                className="input select"
                style={{ width: 160 }}
                value={filterFactStatus}
                onChange={e => setFilterFactStatus(e.target.value)}
              >
                <option value="">All Statuses</option>
                {Object.entries(STATUSES).map(([key, val]) => (
                  <option key={key} value={key}>{val.label}</option>
                ))}
              </select>

              {(filterCategory || filterFactStatus) && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => { setFilterCategory(''); setFilterFactStatus(''); }}
                >
                  <X size={14} /> Clear Filter
                </button>
              )}

              <span className="text-xs text-tertiary" style={{ marginLeft: 'auto' }}>
                Showing {filteredFacts.length} of {facts.length} verified facts
              </span>
            </div>

            {filteredFacts.length === 0 ? (
              <div className="empty-state">
                <Brain size={64} className="empty-state-icon" />
                <h3 className="empty-state-title">No memory facts match filter</h3>
                <p className="empty-state-description">
                  Upload an audio/video recording or paste a conversation to enrich this profile.
                </p>
                <Link href={`/conversations/new?prospectId=${id}`} className="btn btn-primary">
                  <Plus size={16} /> Add Interaction
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {Object.entries(factsByCategory).map(([category, categoryFacts]) => {
                  const catConfig = CATEGORIES[category] || { label: category, color: 'gray', icon: '📌' };

                  return (
                    <div key={category} className="card stagger-item">
                      <div className="flex items-center justify-between mb-4 pb-2" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                        <div className="flex items-center gap-2">
                          <span style={{ fontSize: 20 }}>{catConfig.icon}</span>
                          <h3 className="font-semibold text-base">{catConfig.label}</h3>
                          <span className={`badge badge-${catConfig.color}`}>{categoryFacts.length}</span>
                        </div>
                        <span className="text-xs text-tertiary">
                          {categoryFacts.filter(f => f.status === 'active').length} Active
                        </span>
                      </div>

                      <div className="flex flex-col gap-3">
                        {categoryFacts.map(fact => {
                          const isExpanded = expandedFacts.has(fact.id);
                          const statusConfig = STATUSES[fact.status] || STATUSES.active;
                          const confidenceLevel = getConfidenceLevel(fact.confidence);

                          return (
                            <div
                              key={fact.id}
                              style={{
                                background: 'var(--surface-1)',
                                border: '1px solid var(--border-default)',
                                borderRadius: 'var(--radius-lg)',
                                padding: 'var(--space-4)',
                                transition: 'all var(--transition-fast)',
                              }}
                            >
                              <div
                                className="flex items-start gap-3 cursor-pointer"
                                onClick={() => toggleFact(fact.id)}
                              >
                                <div style={{ flex: 1 }}>
                                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)', lineHeight: 1.5 }}>
                                    {fact.content}
                                  </div>

                                  <div className="flex items-center gap-3 mt-3 flex-wrap">
                                    <span className={`badge badge-${statusConfig.color} badge-dot`}>
                                      {statusConfig.label}
                                    </span>

                                    {fact.subcategory && (
                                      <span className="badge badge-gray" style={{ fontSize: 10 }}>
                                        {fact.subcategory}
                                      </span>
                                    )}

                                    <span
                                      className="text-xs"
                                      style={{ color: confidenceLevel.color, fontWeight: 500 }}
                                    >
                                      {fact.confidence}% Confidence
                                    </span>

                                    {fact.evidences?.length > 0 && (
                                      <span className="flex items-center gap-1 text-xs text-tertiary">
                                        <Quote size={11} /> {fact.evidences.length} Quote{fact.evidences.length > 1 ? 's' : ''}
                                      </span>
                                    )}

                                    <span className="text-xs text-muted" style={{ marginLeft: 'auto' }}>
                                      Updated {timeAgo(fact.lastUpdatedAt)}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  {fact.status === 'active' && ['objection', 'risk', 'pain_point'].includes(fact.category) && (
                                    <button
                                      className="btn btn-ghost btn-sm"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setResolvingFact(fact);
                                      }}
                                      title="Mark Objection as Resolved"
                                      style={{ color: 'var(--success)' }}
                                    >
                                      <CheckCircle size={14} /> Resolve
                                    </button>
                                  )}

                                  <button className="btn btn-ghost btn-sm" style={{ padding: 4 }}>
                                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                  </button>
                                </div>
                              </div>

                              {/* Expanded Evidence & Audit Trail */}
                              {isExpanded && (
                                <div style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-3)', borderTop: '1px solid var(--border-subtle)' }}>
                                  {/* Resolution explanation if resolved */}
                                  {fact.resolution && (
                                    <div className="mb-4" style={{
                                      background: 'rgba(16, 185, 129, 0.08)',
                                      border: '1px solid rgba(16, 185, 129, 0.25)',
                                      borderRadius: 'var(--radius-md)',
                                      padding: 'var(--space-3)',
                                    }}>
                                      <div className="flex items-center gap-2 text-xs font-semibold text-success mb-1">
                                        <CheckCircle size={13} /> Resolution Record:
                                      </div>
                                      <div className="text-xs text-secondary">{fact.resolution}</div>
                                    </div>
                                  )}

                                  {/* Verbatim Supporting Evidence Quotations */}
                                  <div className="mb-4">
                                    <h4 className="text-xs font-semibold text-tertiary mb-2" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                      Direct Supporting Evidence Quotations
                                    </h4>

                                    {fact.evidences && fact.evidences.length > 0 ? (
                                      <div className="flex flex-col gap-2">
                                        {fact.evidences.map((ev, idx) => (
                                          <div
                                            key={idx}
                                            className={`quote-box ${ev.role === 'resolving' ? 'resolving' : ev.role === 'contradicting' ? 'contradicting' : ''}`}
                                          >
                                            <div className="flex items-center justify-between mb-1">
                                              <span className="badge badge-blue" style={{ fontSize: 9 }}>
                                                {ev.conversation?.title || 'Interaction Record'}
                                              </span>
                                              {ev.sourceLocation && (
                                                <span className="text-xs text-muted">
                                                  📍 {ev.sourceLocation}
                                                </span>
                                              )}
                                            </div>
                                            <div>"{ev.quotation}"</div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <div className="text-xs text-muted">No explicit quotation attached.</div>
                                    )}
                                  </div>

                                  {/* Change Audit Trail */}
                                  {fact.memoryChanges && fact.memoryChanges.length > 0 && (
                                    <div>
                                      <h4 className="text-xs font-semibold text-tertiary mb-2" style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                        Change Audit Trail
                                      </h4>
                                      <div className="flex flex-col gap-1">
                                        {fact.memoryChanges.map(change => (
                                          <div key={change.id} className="flex items-center gap-2 text-xs">
                                            <Clock size={10} className="text-muted" />
                                            <span className="text-muted">{formatDateTime(change.createdAt)}</span>
                                            <span
                                              className={`badge badge-${change.changeType === 'created' ? 'blue' : change.changeType === 'resolved' ? 'green' : change.changeType === 'contradicted' ? 'red' : 'purple'}`}
                                              style={{ fontSize: 9 }}
                                            >
                                              {change.changeType}
                                            </span>
                                            {change.reason && (
                                              <span className="text-secondary">{change.reason}</span>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 2: NEXT-MEETING BRIEFING
           ───────────────────────────────────────────────────────────── */}
        {activeTab === 'briefing' && (
          <div>
            <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Sparkles size={20} className="text-accent" /> Next-Conversation Executive Briefing
                </h2>
                <p className="text-sm text-secondary">
                  AI-synthesized tactical prep sheet generated directly from persistent prospect memory.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={loadBriefing}
                  disabled={briefingLoading}
                >
                  <RefreshCw size={14} className={briefingLoading ? 'animate-spin' : ''} />
                  Regenerate Briefing
                </button>

                {briefing && (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={copyBriefingToClipboard}
                  >
                    {copiedBriefing ? <Check size={14} /> : <Copy size={14} />}
                    {copiedBriefing ? 'Copied!' : 'Copy Briefing'}
                  </button>
                )}
              </div>
            </div>

            {briefingLoading ? (
              <div className="flex flex-col gap-4">
                <div className="skeleton skeleton-card" style={{ height: 180 }} />
                <div className="grid-2 gap-4">
                  <div className="skeleton skeleton-card" style={{ height: 260 }} />
                  <div className="skeleton skeleton-card" style={{ height: 260 }} />
                </div>
              </div>
            ) : !briefing ? (
              <div className="empty-state">
                <Sparkles size={64} className="empty-state-icon" />
                <h3 className="empty-state-title">Generate AI Briefing</h3>
                <p className="empty-state-description">
                  Generate an evidence-based pre-meeting briefing with objection scripts and recommended talking points.
                </p>
                <button className="btn btn-primary" onClick={loadBriefing}>
                  <Sparkles size={16} /> Generate Briefing Now
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {/* Hero Executive Summary Card */}
                <div className="briefing-hero">
                  <div className="flex items-start justify-between gap-4 mb-4 flex-wrap">
                    <div>
                      <div className="text-xs uppercase font-bold text-accent mb-1" style={{ letterSpacing: '0.08em' }}>
                        Executive Situational Summary
                      </div>
                      <h3 className="text-lg font-semibold text-primary">
                        {prospect.name} · {prospect.company || 'Target Account'}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className={`badge ${briefing.relationship_health === 'strong' ? 'health-badge-strong' : briefing.relationship_health === 'moderate' ? 'health-badge-moderate' : 'health-badge-at-risk'}`}
                        style={{ fontSize: 13, padding: '4px 12px' }}>
                        Relationship Health: {briefing.relationship_health.toUpperCase()}
                      </div>
                      <div className="badge badge-blue" style={{ fontSize: 13, padding: '4px 10px' }}>
                        Health Score: {briefing.health_score}/100
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-secondary" style={{ lineHeight: 1.6 }}>
                    {briefing.executive_summary}
                  </p>

                  {briefing.strategic_advice && (
                    <div className="mt-4 p-3" style={{
                      background: 'rgba(59, 130, 246, 0.1)',
                      borderLeft: '3px solid var(--accent-blue)',
                      borderRadius: '0 var(--radius-md) var(--radius-md) 0',
                    }}>
                      <div className="text-xs font-bold text-accent mb-1">🎯 STRATEGIC DIRECTIVE FOR THIS MEETING:</div>
                      <div className="text-xs text-primary">{briefing.strategic_advice}</div>
                    </div>
                  )}
                </div>

                {/* 2-Column Priorities & Objections */}
                <div className="grid-2 gap-6">
                  {/* Unresolved Objections & Talk Tracks */}
                  <div className="card">
                    <h3 className="font-semibold text-base mb-4 flex items-center gap-2 text-warning">
                      <AlertTriangle size={18} /> Unresolved Objections & Talk Tracks
                    </h3>

                    {briefing.unresolved_objections?.length > 0 ? (
                      <div className="flex flex-col gap-3">
                        {briefing.unresolved_objections.map((item, idx) => (
                          <div key={idx} className="talk-track-item">
                            <div className="text-sm font-semibold text-primary mb-1">
                              ⚠️ {item.objection}
                            </div>
                            {item.evidence && (
                              <div className="quote-box mb-2" style={{ fontSize: 11, padding: '4px 8px' }}>
                                "{item.evidence}"
                              </div>
                            )}
                            <div className="text-xs text-success" style={{
                              background: 'rgba(16, 185, 129, 0.08)',
                              padding: '6px 10px',
                              borderRadius: 'var(--radius-sm)',
                              borderLeft: '2px solid var(--success)',
                            }}>
                              <span className="font-semibold">Recommended Talk Track:</span> {item.recommended_handling}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                        <CheckCircle size={36} className="text-success mb-2" />
                        <div className="text-sm text-secondary">No active objections recorded!</div>
                      </div>
                    )}
                  </div>

                  {/* Pending Commitments & Deliverables */}
                  <div className="card">
                    <h3 className="font-semibold text-base mb-4 flex items-center gap-2 text-primary">
                      <Clock size={18} className="text-accent" /> Pending Commitments & Action Items
                    </h3>

                    {briefing.pending_commitments?.length > 0 ? (
                      <div className="flex flex-col gap-3">
                        {briefing.pending_commitments.map((item, idx) => (
                          <div key={idx} className="talk-track-item">
                            <div className="flex items-center justify-between mb-1">
                              <span className="badge badge-purple" style={{ fontSize: 10 }}>
                                Owner: {item.owner || 'Account Team'}
                              </span>
                              {item.deadline && (
                                <span className="text-xs text-warning flex items-center gap-1">
                                  <Calendar size={11} /> {item.deadline}
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-primary">{item.commitment}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="empty-state" style={{ padding: 'var(--space-6)' }}>
                        <Clock size={36} className="text-tertiary mb-2" />
                        <div className="text-sm text-secondary">No pending commitments tracked.</div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Suggested Talking Points & Priorities */}
                <div className="grid-2 gap-6">
                  {/* Top Priorities & Buying Signals */}
                  <div className="card">
                    <h3 className="font-semibold text-base mb-3 flex items-center gap-2 text-primary">
                      <Target size={18} className="text-success" /> Prospect's Top Interests & Buying Signals
                    </h3>
                    <ul className="flex flex-col gap-2">
                      {briefing.top_priorities?.map((priority, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-secondary">
                          <CheckCircle size={15} className="text-success" style={{ minWidth: 15, marginTop: 2 }} />
                          <span>{priority}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Suggested Talking Points */}
                  <div className="card">
                    <h3 className="font-semibold text-base mb-3 flex items-center gap-2 text-primary">
                      <MessageSquare size={18} className="text-accent" /> Recommended Meeting Agenda & Questions
                    </h3>
                    <ul className="flex flex-col gap-2">
                      {briefing.suggested_talking_points?.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-secondary">
                          <ArrowRight size={15} className="text-accent" style={{ minWidth: 15, marginTop: 2 }} />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Risk Factors */}
                {briefing.risk_factors?.length > 0 && (
                  <div className="card" style={{ borderLeft: '4px solid var(--danger)' }}>
                    <h3 className="font-semibold text-base mb-2 flex items-center gap-2 text-danger">
                      <AlertTriangle size={18} /> Red Flags & Competitor Watch
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {briefing.risk_factors.map((risk, idx) => (
                        <span key={idx} className="badge badge-red" style={{ fontSize: 12, padding: '6px 12px' }}>
                          ⚠️ {risk}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 3: CHANGE TIMELINE & AUDIT TRAIL
           ───────────────────────────────────────────────────────────── */}
        {activeTab === 'timeline' && (
          <div>
            <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
              <div>
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <History size={20} className="text-accent" /> Memory Evolution & Audit Timeline
                </h2>
                <p className="text-sm text-secondary">
                  Complete immutable ledger of every fact creation, status transition, and evidence link across all touchpoints.
                </p>
              </div>

              <button className="btn btn-secondary btn-sm" onClick={loadTimeline} disabled={timelineLoading}>
                <RefreshCw size={14} className={timelineLoading ? 'animate-spin' : ''} /> Refresh
              </button>
            </div>

            {timelineLoading ? (
              <div className="flex flex-col gap-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="skeleton skeleton-card" style={{ height: 110 }} />
                ))}
              </div>
            ) : timelineData.length === 0 ? (
              <div className="empty-state">
                <History size={64} className="empty-state-icon" />
                <h3 className="empty-state-title">No memory changes recorded yet</h3>
                <p className="empty-state-description">
                  Every time a conversation is ingested or a fact is resolved, an entry is permanently logged here.
                </p>
              </div>
            ) : (
              <div className="timeline-track">
                {timelineData.map((change, idx) => {
                  const chType = change.changeType || 'created';
                  const dotClass = chType === 'resolved' ? 'resolved' : chType === 'contradicted' ? 'contradicted' : chType === 'updated' ? 'updated' : 'created';

                  return (
                    <div key={change.id || idx} className="timeline-item stagger-item">
                      <div className={`timeline-dot ${dotClass}`}>
                        {chType === 'resolved' ? <CheckCircle size={15} /> : chType === 'contradicted' ? <AlertTriangle size={15} /> : <Brain size={15} />}
                      </div>

                      <div className="card">
                        <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                          <div className="flex items-center gap-2">
                            <span className={`badge badge-${chType === 'resolved' ? 'green' : chType === 'contradicted' ? 'red' : chType === 'updated' ? 'amber' : 'blue'}`}>
                              {chType.toUpperCase()}
                            </span>
                            {change.fact?.category && (
                              <span className="badge badge-gray" style={{ fontSize: 10 }}>
                                {change.fact.category}
                              </span>
                            )}
                          </div>

                          <span className="text-xs text-muted flex items-center gap-1">
                            <Clock size={11} /> {formatDateTime(change.createdAt)}
                          </span>
                        </div>

                        <div className="text-sm font-semibold text-primary mb-1">
                          {change.newValue || change.fact?.content}
                        </div>

                        {change.previousValue && change.previousValue !== change.newValue && (
                          <div className="text-xs text-tertiary mb-2" style={{ textDecoration: 'line-through' }}>
                            Prior Value: {change.previousValue}
                          </div>
                        )}

                        {change.reason && (
                          <div className="text-xs text-secondary mb-3">
                            <span className="text-tertiary">Reason:</span> {change.reason}
                          </div>
                        )}

                        {change.conversation && (
                          <div className="flex items-center justify-between pt-2 border-t border-subtle text-xs text-tertiary">
                            <span>
                              Source: <strong>{change.conversation.title}</strong>
                              {change.conversation.salesRep && ` (by ${change.conversation.salesRep.name})`}
                            </span>
                            <span className={`channel-tag channel-${change.conversation.channel}`} style={{ fontSize: 10 }}>
                              {change.conversation.channel}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 4: CONVERSATIONS
           ───────────────────────────────────────────────────────────── */}
        {activeTab === 'conversations' && (
          <div>
            <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
              <div>
                <h2 className="text-xl font-bold">Interactions & Transcripts</h2>
                <p className="text-sm text-secondary">
                  Calls, meetings, emails, and chats recorded for this prospect.
                </p>
              </div>

              <Link href={`/conversations/new?prospectId=${id}`} className="btn btn-primary btn-sm">
                <Plus size={14} /> Add Conversation
              </Link>
            </div>

            {conversations.length === 0 ? (
              <div className="empty-state">
                <MessageSquare size={64} className="empty-state-icon" />
                <h3 className="empty-state-title">No conversations recorded</h3>
                <p className="empty-state-description">Add the first call recording or email to build prospect memory.</p>
                <Link href={`/conversations/new?prospectId=${id}`} className="btn btn-primary">
                  <Plus size={16} /> Add Interaction
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {conversations.map((conv, i) => {
                  const chConfig = CHANNELS[conv.channel] || CHANNELS.transcript;
                  return (
                    <div
                      key={conv.id}
                      className="card card-clickable stagger-item"
                      style={{ animationDelay: `${i * 40}ms` }}
                      onClick={() => setSelectedConversation(conv)}
                    >
                      <div className="flex items-center gap-4 flex-wrap">
                        <span className={`channel-tag ${chConfig.className}`}>
                          {chConfig.icon} {chConfig.label}
                        </span>

                        <div style={{ flex: 1, minWidth: 200 }}>
                          <div className="font-medium text-base text-primary">{conv.title}</div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-tertiary">
                            {conv.salesRep && <span>Rep: <strong>{conv.salesRep.name}</strong></span>}
                            <span><Clock size={11} /> {formatDateTime(conv.occurredAt)}</span>
                            {conv.durationSeconds && <span>Duration: {Math.round(conv.durationSeconds / 60)} min</span>}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className={`badge badge-${conv.status === 'completed' ? 'green' : conv.status === 'failed' ? 'red' : 'blue'} badge-dot`}>
                            {conv.status}
                          </span>
                          <button className="btn btn-secondary btn-sm" onClick={(e) => {
                            e.stopPropagation();
                            setSelectedConversation(conv);
                          }}>
                            View Transcript
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            title="Delete Conversation"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setDeletingConversation(conv);
                            }}
                            style={{ color: '#EF4444', padding: '6px 8px', cursor: 'pointer' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ─────────────────────────────────────────────────────────────
            TAB 5: CONTACT & STAKEHOLDER DETAILS
           ───────────────────────────────────────────────────────────── */}
        {activeTab === 'contact' && (
          <div className="card stagger-item">
            <h3 className="card-title mb-4">Stakeholder Profile & Account Context</h3>
            <div className="flex flex-col gap-4">
              {[
                { icon: User, label: 'Full Name', value: prospect.name },
                { icon: Building2, label: 'Company', value: prospect.company },
                { icon: User, label: 'Job Title', value: prospect.title },
                { icon: Mail, label: 'Email', value: prospect.email },
                { icon: Phone, label: 'Phone', value: prospect.phone },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-4" style={{
                  padding: 'var(--space-3) 0',
                  borderBottom: '1px solid var(--border-subtle)',
                }}>
                  <Icon size={16} className="text-tertiary" style={{ minWidth: 16 }} />
                  <div>
                    <div className="text-xs text-tertiary">{label}</div>
                    <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {value || '—'}
                    </div>
                  </div>
                </div>
              ))}

              <div className="flex items-center gap-4" style={{ padding: 'var(--space-3) 0', borderBottom: '1px solid var(--border-subtle)' }}>
                <Clock size={16} className="text-tertiary" style={{ minWidth: 16 }} />
                <div>
                  <div className="text-xs text-tertiary">Last Recorded Interaction</div>
                  <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                    {prospect.lastInteraction ? formatDateTime(prospect.lastInteraction) : 'Never'}
                  </div>
                </div>
              </div>

              {prospect.organization && (
                <div className="flex items-center gap-4" style={{ padding: 'var(--space-3) 0' }}>
                  <Building2 size={16} className="text-tertiary" style={{ minWidth: 16 }} />
                  <div>
                    <div className="text-xs text-tertiary">Owning Sales Organization</div>
                    <div className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                      {prospect.organization.name}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────
          MODAL 1: VIEW FULL TRANSCRIPT & CONVERSATION
         ───────────────────────────────────────────────────────────── */}
      {selectedConversation && (
        <div className="modal-backdrop" onClick={() => setSelectedConversation(null)}>
          <div className="modal" style={{ maxWidth: 750 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">{selectedConversation.title}</h3>
                <div className="text-xs text-tertiary mt-1">
                  Channel: {selectedConversation.channel.toUpperCase()} · Recorded {formatDateTime(selectedConversation.occurredAt)}
                </div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelectedConversation(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto' }}>
              {selectedConversation.analysisResult && (
                <div className="mb-4 p-3" style={{ background: 'var(--surface-1)', borderRadius: 'var(--radius-md)' }}>
                  <div className="text-xs font-bold text-accent mb-1">AI Executive Summary:</div>
                  <div className="text-xs text-secondary">
                    {(() => {
                      try {
                        const parsed = JSON.parse(selectedConversation.analysisResult);
                        return parsed.summary;
                      } catch {
                        return selectedConversation.analysisResult;
                      }
                    })()}
                  </div>
                </div>
              )}

              <div className="text-xs font-bold text-tertiary uppercase mb-2" style={{ letterSpacing: '0.05em' }}>
                Full Dialogue / Text Content:
              </div>
              <div style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-4)',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                whiteSpace: 'pre-wrap',
                lineHeight: 1.6,
                color: '#E2E8F0',
              }}>
                {selectedConversation.rawContent || selectedConversation.transcription || 'No transcript text available.'}
              </div>
            </div>

            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{ color: '#EF4444', cursor: 'pointer' }}
                onClick={() => {
                  const target = selectedConversation;
                  setSelectedConversation(null);
                  setDeletingConversation(target);
                }}
              >
                <Trash2 size={14} /> Delete Conversation
              </button>
              <button className="btn btn-secondary" onClick={() => setSelectedConversation(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL: DELETE CONVERSATION CONFIRMATION
         ───────────────────────────────────────────────────────────── */}
      {deletingConversation && (
        <div
          className="modal-backdrop"
          style={{ zIndex: 10000 }}
          onClick={() => !isDeletingConversation && setDeletingConversation(null)}
        >
          <div className="modal" style={{ maxWidth: 460, zIndex: 10001 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <AlertTriangle size={20} style={{ color: '#EF4444' }} />
                <h3 className="modal-title" style={{ color: '#EF4444' }}>Delete Conversation</h3>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setDeletingConversation(null)}
                disabled={isDeletingConversation}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p className="text-secondary text-sm mb-3">
                Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{deletingConversation.title}</strong>?
              </p>
              <div style={{
                background: 'var(--surface-1)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-3)',
                fontSize: 13,
                borderLeft: '3px solid #EF4444',
                color: 'var(--text-secondary)'
              }}>
                This action is permanent and will remove:
                <ul style={{ paddingLeft: 18, marginTop: 6, marginBottom: 0, color: 'var(--text-tertiary)' }}>
                  <li>Conversation audio & transcript records</li>
                  <li>Linked intelligence facts & quote evidence</li>
                  <li>Interaction history logs</li>
                </ul>
              </div>
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeletingConversation(null)}
                disabled={isDeletingConversation}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeleteConversation}
                disabled={isDeletingConversation}
              >
                <Trash2 size={15} />
                {isDeletingConversation ? 'Deleting...' : 'Delete Conversation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL 2: RESOLVE OBJECTION / FACT
         ───────────────────────────────────────────────────────────── */}
      {resolvingFact && (
        <div className="modal-backdrop" onClick={() => setResolvingFact(null)}>
          <div className="modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Mark Fact as Resolved</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setResolvingFact(null)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleResolveFact}>
              <div className="modal-body">
                <div className="mb-3 text-sm text-secondary">
                  <strong>Fact:</strong> "{resolvingFact.content}"
                </div>

                <div className="form-group">
                  <label className="label">Resolution Explanation / Evidence</label>
                  <textarea
                    className="input textarea"
                    rows={4}
                    placeholder="e.g. Addressed during security review with Marcus Brody; 90-day auto-purge confirmed."
                    value={resolutionNote}
                    onChange={e => setResolutionNote(e.target.value)}
                    required
                  />
                  <span className="text-xs text-muted mt-1">
                    This resolution note will be permanently logged into the prospect's memory change audit trail.
                  </span>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setResolvingFact(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ background: 'var(--success)' }}>
                  Confirm Resolution
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default function ProspectDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="page-container" style={{ paddingTop: 'var(--space-8)' }}>
          <div className="skeleton" style={{ height: 32, width: 200, marginBottom: 24 }} />
          <div className="skeleton skeleton-card" style={{ height: 200, marginBottom: 24 }} />
          <div className="skeleton skeleton-card" style={{ height: 400 }} />
        </div>
      }
    >
      <ProspectDetailContent params={params} />
    </Suspense>
  );
}


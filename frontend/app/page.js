'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  MessageSquare,
  Brain,
  AlertTriangle,
  TrendingUp,
  Clock,
  Plus,
  ArrowRight,
  Zap,
  Activity,
} from 'lucide-react';
import { timeAgo, getInitials, getAvatarColor, CHANNELS, truncate } from '@/lib/utils';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentConversations, setRecentConversations] = useState([]);
  const [recentProspects, setRecentProspects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const [statsRes, convsRes, prospectsRes] = await Promise.all([
          fetch('/api/dashboard/stats'),
          fetch('/api/conversations?limit=5'),
          fetch('/api/prospects?limit=6'),
        ]);

        if (statsRes.ok) setStats(await statsRes.json());
        if (convsRes.ok) {
          const data = await convsRes.json();
          setRecentConversations(data.conversations || []);
        }
        if (prospectsRes.ok) {
          const data = await prospectsRes.json();
          setRecentProspects(data.prospects || []);
        }
      } catch (err) {
        console.error('Dashboard load error:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  return (
    <>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-inner">
          <div className="page-header-left">
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">
              Your prospect intelligence overview
            </p>
          </div>
          <div className="page-header-actions">
            <Link href="/conversations/new" className="btn btn-primary">
              <Plus size={16} />
              New Conversation
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="page-container">
        {/* Stats Grid */}
        <div className="grid-4 mb-8">
          <div className="stat-card blue stagger-item">
            <div className="stat-card-icon blue">
              <Users size={20} />
            </div>
            <div className="stat-card-value">
              {loading ? '—' : stats?.totalProspects ?? 0}
            </div>
            <div className="stat-card-label">Active Prospects</div>
          </div>

          <div className="stat-card green stagger-item">
            <div className="stat-card-icon green">
              <MessageSquare size={20} />
            </div>
            <div className="stat-card-value">
              {loading ? '—' : stats?.totalConversations ?? 0}
            </div>
            <div className="stat-card-label">Conversations</div>
          </div>

          <div className="stat-card purple stagger-item">
            <div className="stat-card-icon purple">
              <Brain size={20} />
            </div>
            <div className="stat-card-value">
              {loading ? '—' : stats?.totalFacts ?? 0}
            </div>
            <div className="stat-card-label">Memory Facts</div>
          </div>

          <div className="stat-card amber stagger-item">
            <div className="stat-card-icon amber">
              <AlertTriangle size={20} />
            </div>
            <div className="stat-card-value">
              {loading ? '—' : stats?.unresolvedIssues ?? 0}
            </div>
            <div className="stat-card-label">Unresolved Issues</div>
          </div>
        </div>

        <div className="grid-2" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
          {/* Recent Conversations */}
          <div className="card stagger-item">
            <div className="card-header">
              <h2 className="card-title flex items-center gap-2">
                <Activity size={18} className="text-accent" />
                Recent Activity
              </h2>
              <Link href="/conversations" className="btn btn-ghost btn-sm">
                View All <ArrowRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div className="flex-col gap-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="skeleton skeleton-card" style={{ height: 72 }} />
                ))}
              </div>
            ) : recentConversations.length === 0 ? (
              <div className="empty-state" style={{ padding: 'var(--space-8) var(--space-4)' }}>
                <MessageSquare size={40} className="empty-state-icon" />
                <p className="empty-state-title text-lg">No conversations yet</p>
                <p className="empty-state-description">
                  Upload a recording or paste a conversation to get started.
                </p>
                <Link href="/conversations/new" className="btn btn-primary btn-sm">
                  <Plus size={14} /> Add First Conversation
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {recentConversations.map((conv) => {
                  const channel = CHANNELS[conv.channel] || CHANNELS.transcript;
                  return (
                    <Link
                      key={conv.id}
                      href={`/prospects/${conv.prospectId}/conversations`}
                      style={{ textDecoration: 'none' }}
                    >
                      <div className="fact-card card-clickable">
                        <div className="flex items-center gap-3">
                          <span className={`channel-tag ${channel.className}`}>
                            {channel.icon} {channel.label}
                          </span>
                          <span className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
                            {conv.title}
                          </span>
                          <span className="text-xs text-tertiary" style={{ marginLeft: 'auto' }}>
                            {timeAgo(conv.createdAt)}
                          </span>
                        </div>
                        <div className="text-xs text-secondary mt-2">
                          {conv.prospect?.name && (
                            <span>with <strong>{conv.prospect.name}</strong></span>
                          )}
                          {conv.status === 'completed' && (
                            <span className="badge badge-green badge-dot" style={{ marginLeft: 8 }}>Analyzed</span>
                          )}
                          {conv.status === 'processing' && (
                            <span className="badge badge-blue badge-dot" style={{ marginLeft: 8 }}>Processing</span>
                          )}
                          {conv.status === 'pending' && (
                            <span className="badge badge-gray badge-dot" style={{ marginLeft: 8 }}>Pending</span>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Prospects */}
          <div className="card stagger-item">
            <div className="card-header">
              <h2 className="card-title flex items-center gap-2">
                <Users size={18} className="text-accent" />
                Prospects
              </h2>
              <Link href="/prospects" className="btn btn-ghost btn-sm">
                View All <ArrowRight size={14} />
              </Link>
            </div>

            {loading ? (
              <div className="flex-col gap-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="skeleton" style={{ height: 56 }} />
                ))}
              </div>
            ) : recentProspects.length === 0 ? (
              <div className="empty-state" style={{ padding: 'var(--space-8) var(--space-4)' }}>
                <Users size={40} className="empty-state-icon" />
                <p className="empty-state-title text-lg">No prospects yet</p>
                <p className="empty-state-description">
                  Add your first prospect to start building their memory.
                </p>
                <Link href="/prospects" className="btn btn-primary btn-sm">
                  <Plus size={14} /> Add Prospect
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {recentProspects.map((prospect) => {
                  const color = getAvatarColor(prospect.name);
                  return (
                    <Link
                      key={prospect.id}
                      href={`/prospects/${prospect.id}`}
                      style={{ textDecoration: 'none' }}
                    >
                      <div className="fact-card card-clickable flex items-center gap-3" style={{ padding: 'var(--space-3) var(--space-4)' }}>
                        <div className={`avatar avatar-sm avatar-${color}`}>
                          {getInitials(prospect.name)}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="font-medium text-sm truncate" style={{ color: 'var(--text-primary)' }}>
                            {prospect.name}
                          </div>
                          <div className="text-xs text-tertiary truncate">
                            {prospect.company || prospect.title || 'No company'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`badge badge-${prospect.status === 'active' ? 'green' : 'gray'} badge-dot`}>
                            {prospect.status}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Quick Tips Card */}
        <div className="card mt-8 stagger-item" style={{
          background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.08) 0%, rgba(139, 92, 246, 0.05) 100%)',
          border: '1px solid rgba(59, 130, 246, 0.15)',
        }}>
          <div className="flex items-center gap-3 mb-4">
            <div className="stat-card-icon blue">
              <Zap size={20} />
            </div>
            <h3 className="font-semibold text-lg">Getting Started</h3>
          </div>
          <div className="grid-3" style={{ gap: 'var(--space-4)' }}>
            <div className="flex items-start gap-3">
              <span className="badge badge-blue" style={{ minWidth: 24, justifyContent: 'center' }}>1</span>
              <div>
                <p className="font-medium text-sm">Set up your organization</p>
                <p className="text-xs text-tertiary mt-1">Add your company and sales reps</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="badge badge-blue" style={{ minWidth: 24, justifyContent: 'center' }}>2</span>
              <div>
                <p className="font-medium text-sm">Add prospects</p>
                <p className="text-xs text-tertiary mt-1">Create profiles for your contacts</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="badge badge-blue" style={{ minWidth: 24, justifyContent: 'center' }}>3</span>
              <div>
                <p className="font-medium text-sm">Upload conversations</p>
                <p className="text-xs text-tertiary mt-1">Paste text or upload recordings to build memory</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

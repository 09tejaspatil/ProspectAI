'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Search,
  Filter,
  Plus,
  Clock,
  X,
  Brain,
  Users,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { timeAgo, formatDateTime, CHANNELS, truncate } from '@/lib/utils';

export default function ConversationsPage() {
  const toast = useToast();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterChannel, setFilterChannel] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [deletingConv, setDeletingConv] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadConversations = async () => {
    try {
      const params = new URLSearchParams();
      if (filterChannel) params.set('channel', filterChannel);
      if (filterStatus) params.set('status', filterStatus);

      const res = await fetch(`/api/conversations?${params}`);
      if (res.ok) {
        const data = await res.json();
        let convs = data.conversations || [];
        if (search) {
          const q = search.toLowerCase();
          convs = convs.filter(c =>
            c.title.toLowerCase().includes(q) ||
            c.prospect?.name?.toLowerCase().includes(q)
          );
        }
        setConversations(convs);
      }
    } catch (err) {
      toast.error('Error', 'Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConversation = async () => {
    if (!deletingConv) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/conversations/${deletingConv.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setConversations(prev => prev.filter(c => c.id !== deletingConv.id));
        toast.success('Conversation Deleted', `"${deletingConv.title}" was removed.`);
        setDeletingConv(null);
      } else {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to delete conversation');
      }
    } catch (err) {
      toast.error('Delete Failed', err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadConversations, 300);
    return () => clearTimeout(timer);
  }, [search, filterChannel, filterStatus]);

  return (
    <>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-inner">
          <div className="page-header-left">
            <div className="page-breadcrumb">
              <Link href="/">Dashboard</Link>
              <span className="page-breadcrumb-sep">/</span>
              <span>Conversations</span>
            </div>
            <h1 className="page-title">Conversations</h1>
            <p className="page-subtitle">
              All prospect interactions across channels
            </p>
          </div>
          <div className="page-header-actions">
            <Link href="/conversations/new" className="btn btn-primary">
              <Plus size={16} /> New Conversation
            </Link>
          </div>
        </div>
      </div>

      <div className="page-container">
        {/* Filters */}
        <div className="flex items-center gap-4 mb-6 flex-wrap">
          <div className="search-bar" style={{ flex: 1, maxWidth: 400 }}>
            <Search size={16} className="search-bar-icon" />
            <input
              type="text"
              className="input"
              placeholder="Search conversations..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>
          <select className="input select" style={{ width: 160 }} value={filterChannel}
            onChange={e => setFilterChannel(e.target.value)}>
            <option value="">All Channels</option>
            {Object.entries(CHANNELS).map(([key, val]) => (
              <option key={key} value={key}>{val.icon} {val.label}</option>
            ))}
          </select>
          <select className="input select" style={{ width: 160 }} value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="transcribing">Transcribing</option>
            <option value="analyzing">Analyzing</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
          </select>
          {(search || filterChannel || filterStatus) && (
            <button className="btn btn-ghost btn-sm"
              onClick={() => { setSearch(''); setFilterChannel(''); setFilterStatus(''); }}>
              <X size={14} /> Clear
            </button>
          )}
        </div>

        {/* Conversations List */}
        {loading ? (
          <div className="flex flex-col gap-3">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="skeleton skeleton-card" style={{ height: 88 }} />
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="empty-state">
            <MessageSquare size={64} className="empty-state-icon" />
            <h2 className="empty-state-title">
              {search || filterChannel || filterStatus ? 'No matching conversations' : 'No conversations yet'}
            </h2>
            <p className="empty-state-description">
              {search || filterChannel || filterStatus
                ? 'Try adjusting your filters'
                : 'Upload a recording or paste a conversation to get started.'}
            </p>
            {!search && !filterChannel && !filterStatus && (
              <Link href="/conversations/new" className="btn btn-primary">
                <Plus size={16} /> Add First Conversation
              </Link>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {conversations.map((conv, i) => {
              const chConfig = CHANNELS[conv.channel] || CHANNELS.transcript;

              return (
                <div
                  key={conv.id}
                  className="card stagger-item"
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  <div className="flex items-center gap-4 flex-wrap">
                    <Link
                      href={`/prospects/${conv.prospectId}`}
                      style={{
                        textDecoration: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-3)',
                        flex: 1,
                        minWidth: 240,
                        color: 'inherit',
                      }}
                    >
                      <span className={`channel-tag ${chConfig.className}`}>
                        {chConfig.icon} {chConfig.label}
                      </span>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="font-medium truncate text-primary" style={{ fontSize: 15 }}>
                          {conv.title}
                        </div>
                        <div className="flex items-center gap-3 mt-1 text-xs text-tertiary">
                          {conv.prospect && (
                            <span className="flex items-center gap-1">
                              <Users size={11} /> {conv.prospect.name}
                              {conv.prospect.company && ` · ${conv.prospect.company}`}
                            </span>
                          )}
                          {conv.salesRep && (
                            <span>by {conv.salesRep.name}</span>
                          )}
                        </div>
                      </div>
                    </Link>

                    <div className="flex items-center gap-3" style={{ flexShrink: 0 }}>
                      {conv._count?.evidences > 0 && (
                        <span className="badge badge-purple" style={{ fontSize: 10 }}>
                          <Brain size={10} /> {conv._count.evidences} facts
                        </span>
                      )}
                      <span className={`badge badge-${conv.status === 'completed' ? 'green' : conv.status === 'failed' ? 'red' : conv.status === 'pending' ? 'gray' : 'blue'} badge-dot`}>
                        {conv.status}
                      </span>
                      <span className="text-xs text-muted" style={{ minWidth: 80, textAlign: 'right' }}>
                        {timeAgo(conv.createdAt)}
                      </span>
                      <Link
                        href={`/prospects/${conv.prospectId}`}
                        className="btn btn-secondary btn-sm"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        title="Delete Conversation"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDeletingConv(conv);
                        }}
                        style={{
                          padding: '6px 10px',
                          color: '#EF4444',
                          borderRadius: 'var(--radius-md)',
                          cursor: 'pointer',
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deletingConv && (
        <div className="modal-backdrop" style={{ zIndex: 10000 }} onClick={() => !isDeleting && setDeletingConv(null)}>
          <div className="modal" style={{ maxWidth: 460, zIndex: 10001 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="flex items-center gap-2">
                <AlertTriangle size={20} style={{ color: '#EF4444' }} />
                <h3 className="modal-title" style={{ color: '#EF4444' }}>Delete Conversation</h3>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setDeletingConv(null)}
                disabled={isDeleting}
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p className="text-secondary text-sm mb-3">
                Are you sure you want to delete <strong style={{ color: 'var(--text-primary)' }}>{deletingConv.title}</strong>?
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
                onClick={() => setDeletingConv(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={handleDeleteConversation}
                disabled={isDeleting}
              >
                <Trash2 size={15} />
                {isDeleting ? 'Deleting...' : 'Delete Conversation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

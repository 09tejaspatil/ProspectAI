'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users,
  Plus,
  Search,
  Building2,
  MessageSquare,
  Brain,
  Filter,
  X,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { getInitials, getAvatarColor, timeAgo, PROSPECT_STATUSES } from '@/lib/utils';

export default function ProspectsPage() {
  const toast = useToast();
  const [prospects, setProspects] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterOrg, setFilterOrg] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    orgId: '', name: '', company: '', title: '', email: '', phone: '',
  });

  const loadProspects = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (filterOrg) params.set('orgId', filterOrg);
      if (filterStatus) params.set('status', filterStatus);

      const res = await fetch(`/api/prospects?${params}`);
      if (res.ok) {
        const data = await res.json();
        setProspects(data.prospects || []);
      }
    } catch (err) {
      toast.error('Error', 'Failed to load prospects');
    } finally {
      setLoading(false);
    }
  };

  const loadOrgs = async () => {
    try {
      const res = await fetch('/api/organizations');
      if (res.ok) {
        const data = await res.json();
        setOrganizations(data.organizations || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadOrgs();
    loadProspects();
  }, []);

  useEffect(() => {
    const timer = setTimeout(loadProspects, 300);
    return () => clearTimeout(timer);
  }, [search, filterOrg, filterStatus]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formData.orgId || !formData.name.trim()) {
      toast.warning('Required', 'Please select an organization and enter a name');
      return;
    }

    try {
      const res = await fetch('/api/prospects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success('Created', 'Prospect added successfully');
        setShowModal(false);
        setFormData({ orgId: formData.orgId, name: '', company: '', title: '', email: '', phone: '' });
        loadProspects();
      } else {
        const err = await res.json();
        toast.error('Error', err.message);
      }
    } catch (err) {
      toast.error('Error', 'Failed to create prospect');
    }
  };

  return (
    <>
      {/* Header */}
      <div className="page-header">
        <div className="page-header-inner">
          <div className="page-header-left">
            <div className="page-breadcrumb">
              <Link href="/">Dashboard</Link>
              <span className="page-breadcrumb-sep">/</span>
              <span>Prospects</span>
            </div>
            <h1 className="page-title">Prospects</h1>
            <p className="page-subtitle">
              Manage your prospects and their intelligence profiles
            </p>
          </div>
          <div className="page-header-actions">
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} />
              Add Prospect
            </button>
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
              placeholder="Search prospects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>
          <select
            className="input select"
            style={{ width: 200 }}
            value={filterOrg}
            onChange={(e) => setFilterOrg(e.target.value)}
          >
            <option value="">All Organizations</option>
            {organizations.map(org => (
              <option key={org.id} value={org.id}>{org.name}</option>
            ))}
          </select>
          <select
            className="input select"
            style={{ width: 160 }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="converted">Converted</option>
            <option value="lost">Lost</option>
          </select>
          {(search || filterOrg || filterStatus) && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => { setSearch(''); setFilterOrg(''); setFilterStatus(''); }}
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>

        {/* Prospect Grid */}
        {loading ? (
          <div className="grid-auto">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="skeleton skeleton-card" style={{ height: 180 }} />
            ))}
          </div>
        ) : prospects.length === 0 ? (
          <div className="empty-state">
            <Users size={64} className="empty-state-icon" />
            <h2 className="empty-state-title">
              {search || filterOrg || filterStatus ? 'No matching prospects' : 'No prospects yet'}
            </h2>
            <p className="empty-state-description">
              {search || filterOrg || filterStatus
                ? 'Try adjusting your filters'
                : 'Add your first prospect to start building their memory profile.'}
            </p>
            {!search && !filterOrg && !filterStatus && (
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                <Plus size={16} /> Add First Prospect
              </button>
            )}
          </div>
        ) : (
          <div className="grid-auto">
            {prospects.map((prospect, i) => {
              const color = getAvatarColor(prospect.name);
              const statusConfig = PROSPECT_STATUSES[prospect.status] || PROSPECT_STATUSES.active;

              return (
                <Link key={prospect.id} href={`/prospects/${prospect.id}`} style={{ textDecoration: 'none' }}>
                  <div className={`card card-clickable stagger-item`} style={{ animationDelay: `${i * 50}ms` }}>
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`avatar avatar-${color}`}>
                        {getInitials(prospect.name)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="font-semibold truncate">{prospect.name}</div>
                        <div className="text-xs text-tertiary truncate">
                          {prospect.title}{prospect.title && prospect.company ? ' at ' : ''}{prospect.company}
                        </div>
                      </div>
                      <span className={`badge badge-${statusConfig.color} badge-dot`}>
                        {statusConfig.label}
                      </span>
                    </div>

                    {prospect.organization && (
                      <div className="flex items-center gap-2 text-xs text-tertiary mb-3">
                        <Building2 size={12} />
                        {prospect.organization.name}
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-xs text-secondary">
                      <span className="flex items-center gap-1">
                        <MessageSquare size={12} />
                        {prospect._count?.conversations ?? 0} conversations
                      </span>
                      <span className="flex items-center gap-1">
                        <Brain size={12} />
                        {prospect._count?.memoryFacts ?? 0} facts
                      </span>
                    </div>

                    {prospect.lastInteraction && (
                      <div className="text-xs text-muted mt-3">
                        Last interaction: {timeAgo(prospect.lastInteraction)}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Prospect Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add New Prospect</h2>
              <button className="btn-icon btn-ghost" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body flex flex-col gap-4">
                <div className="input-group">
                  <label className="input-label">Organization *</label>
                  <select
                    className="input select"
                    value={formData.orgId}
                    onChange={(e) => setFormData(prev => ({ ...prev, orgId: e.target.value }))}
                    required
                  >
                    <option value="">Select organization...</option>
                    {organizations.map(org => (
                      <option key={org.id} value={org.id}>{org.name}</option>
                    ))}
                  </select>
                  {organizations.length === 0 && (
                    <p className="text-xs text-warning mt-1">
                      No organizations found. <Link href="/organization" className="text-accent">Create one first</Link>.
                    </p>
                  )}
                </div>

                <div className="input-group">
                  <label className="input-label">Name *</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="John Smith"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>

                <div className="grid-2" style={{ gap: 'var(--space-4)' }}>
                  <div className="input-group">
                    <label className="input-label">Company</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="Acme Inc."
                      value={formData.company}
                      onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Title</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="VP of Engineering"
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: 'var(--space-4)' }}>
                  <div className="input-group">
                    <label className="input-label">Email</label>
                    <input
                      type="email"
                      className="input"
                      placeholder="john@acme.com"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div className="input-group">
                    <label className="input-label">Phone</label>
                    <input
                      type="text"
                      className="input"
                      placeholder="+1 (555) 000-0000"
                      value={formData.phone}
                      onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} />
                  Create Prospect
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

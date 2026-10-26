'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Building2,
  Plus,
  Users,
  UserPlus,
  Mail,
  Briefcase,
  X,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { getInitials, getAvatarColor, formatDate } from '@/lib/utils';

export default function OrganizationPage() {
  const toast = useToast();
  const [organizations, setOrganizations] = useState([]);
  const [salesReps, setSalesReps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showOrgModal, setShowOrgModal] = useState(false);
  const [showRepModal, setShowRepModal] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [repForm, setRepForm] = useState({ orgId: '', name: '', email: '', role: '' });

  const loadData = async () => {
    try {
      const [orgRes, repRes] = await Promise.all([
        fetch('/api/organizations'),
        fetch('/api/sales-reps'),
      ]);

      if (orgRes.ok) {
        const data = await orgRes.json();
        setOrganizations(data.organizations || []);
      }
      if (repRes.ok) {
        const data = await repRes.json();
        setSalesReps(data.salesReps || []);
      }
    } catch (err) {
      toast.error('Error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    if (!orgName.trim()) return;

    try {
      const res = await fetch('/api/organizations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: orgName.trim() }),
      });

      if (res.ok) {
        toast.success('Created', 'Organization added successfully');
        setShowOrgModal(false);
        setOrgName('');
        loadData();
      }
    } catch (err) {
      toast.error('Error', 'Failed to create organization');
    }
  };

  const handleCreateRep = async (e) => {
    e.preventDefault();
    if (!repForm.orgId || !repForm.name.trim() || !repForm.email.trim()) {
      toast.warning('Required', 'Please fill in all required fields');
      return;
    }

    try {
      const res = await fetch('/api/sales-reps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(repForm),
      });

      if (res.ok) {
        toast.success('Created', 'Sales representative added successfully');
        setShowRepModal(false);
        setRepForm({ orgId: repForm.orgId, name: '', email: '', role: '' });
        loadData();
      }
    } catch (err) {
      toast.error('Error', 'Failed to create sales representative');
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
              <span>Organization</span>
            </div>
            <h1 className="page-title">Organization</h1>
            <p className="page-subtitle">
              Manage your organization and sales team
            </p>
          </div>
          <div className="page-header-actions">
            <button className="btn btn-secondary" onClick={() => setShowRepModal(true)}>
              <UserPlus size={16} />
              Add Sales Rep
            </button>
            <button className="btn btn-primary" onClick={() => setShowOrgModal(true)}>
              <Plus size={16} />
              Add Organization
            </button>
          </div>
        </div>
      </div>

      <div className="page-container">
        {loading ? (
          <div className="flex flex-col gap-6">
            {[1, 2].map(i => (
              <div key={i} className="skeleton skeleton-card" style={{ height: 200 }} />
            ))}
          </div>
        ) : (
          <>
            {/* Organizations */}
            {organizations.length === 0 ? (
              <div className="empty-state">
                <Building2 size={64} className="empty-state-icon" />
                <h2 className="empty-state-title">No organizations yet</h2>
                <p className="empty-state-description">
                  Create your first organization to start managing your sales team and prospects.
                </p>
                <button className="btn btn-primary" onClick={() => setShowOrgModal(true)}>
                  <Plus size={16} /> Create Organization
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {organizations.map((org, i) => {
                  const orgReps = salesReps.filter(r => r.orgId === org.id);

                  return (
                    <div key={org.id} className="card stagger-item" style={{ animationDelay: `${i * 100}ms` }}>
                      <div className="card-header">
                        <div className="flex items-center gap-3">
                          <div className="stat-card-icon blue">
                            <Building2 size={20} />
                          </div>
                          <div>
                            <h2 className="card-title">{org.name}</h2>
                            <p className="text-xs text-tertiary">
                              Created {formatDate(org.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="badge badge-blue">
                            <Users size={12} /> {org._count?.salesReps ?? 0} reps
                          </span>
                          <span className="badge badge-green">
                            <Users size={12} /> {org._count?.prospects ?? 0} prospects
                          </span>
                        </div>
                      </div>

                      {/* Sales Reps for this org */}
                      {orgReps.length > 0 ? (
                        <div className="flex flex-col gap-2 mt-4">
                          <h3 className="text-sm font-semibold text-secondary mb-2">Sales Team</h3>
                          {orgReps.map(rep => {
                            const color = getAvatarColor(rep.name);
                            return (
                              <div key={rep.id} className="fact-card flex items-center gap-3">
                                <div className={`avatar avatar-sm avatar-${color}`}>
                                  {getInitials(rep.name)}
                                </div>
                                <div style={{ flex: 1 }}>
                                  <div className="font-medium text-sm">{rep.name}</div>
                                  <div className="text-xs text-tertiary">{rep.role}</div>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-tertiary">
                                  <Mail size={12} />
                                  {rep.email}
                                </div>
                                <span className="badge badge-gray">
                                  {rep._count?.conversations ?? 0} convos
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-sm text-tertiary mt-4" style={{
                          padding: 'var(--space-4)',
                          background: 'var(--surface-1)',
                          borderRadius: 'var(--radius-md)',
                          textAlign: 'center',
                        }}>
                          No sales representatives yet.
                          <button
                            className="btn btn-ghost btn-sm ml-2"
                            onClick={() => {
                              setRepForm(prev => ({ ...prev, orgId: org.id }));
                              setShowRepModal(true);
                            }}
                            style={{ display: 'inline-flex' }}
                          >
                            <UserPlus size={12} /> Add one
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Organization Modal */}
      {showOrgModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowOrgModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Create Organization</h2>
              <button className="btn-icon btn-ghost" onClick={() => setShowOrgModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateOrg}>
              <div className="modal-body">
                <div className="input-group">
                  <label className="input-label">Organization Name *</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Acme Corporation"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    autoFocus
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowOrgModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} /> Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Sales Rep Modal */}
      {showRepModal && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowRepModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h2 className="modal-title">Add Sales Representative</h2>
              <button className="btn-icon btn-ghost" onClick={() => setShowRepModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateRep}>
              <div className="modal-body flex flex-col gap-4">
                <div className="input-group">
                  <label className="input-label">Organization *</label>
                  <select
                    className="input select"
                    value={repForm.orgId}
                    onChange={(e) => setRepForm(prev => ({ ...prev, orgId: e.target.value }))}
                    required
                  >
                    <option value="">Select organization...</option>
                    {organizations.map(org => (
                      <option key={org.id} value={org.id}>{org.name}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label className="input-label">Full Name *</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Jane Doe"
                    value={repForm.name}
                    onChange={(e) => setRepForm(prev => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Email *</label>
                  <input
                    type="email"
                    className="input"
                    placeholder="jane@company.com"
                    value={repForm.email}
                    onChange={(e) => setRepForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                </div>
                <div className="input-group">
                  <label className="input-label">Role</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Sales Representative"
                    value={repForm.role}
                    onChange={(e) => setRepForm(prev => ({ ...prev, role: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowRepModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  <UserPlus size={16} /> Add Representative
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

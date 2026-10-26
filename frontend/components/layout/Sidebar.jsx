'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Building2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Brain,
  Zap,
} from 'lucide-react';
import { useState } from 'react';

const navigation = [
  {
    section: 'Main',
    items: [
      { name: 'Dashboard', href: '/', icon: LayoutDashboard },
      { name: 'Prospects', href: '/prospects', icon: Users },
      { name: 'Conversations', href: '/conversations', icon: MessageSquare },
    ],
  },
  {
    section: 'Manage',
    items: [
      { name: 'Organization', href: '/organization', icon: Building2 },
    ],
  },
  {
    section: 'Quick Actions',
    items: [
      { name: 'New Conversation', href: '/conversations/new', icon: Plus, highlight: true },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  const isActive = (href) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">
          <Brain size={20} color="white" />
        </div>
        {!collapsed && <span className="sidebar-logo-text">ProspectAI</span>}
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {navigation.map((section) => (
          <div key={section.section}>
            {!collapsed && (
              <div className="sidebar-section-label">{section.section}</div>
            )}
            {section.items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`sidebar-link ${isActive(item.href) ? 'active' : ''}`}
                  title={collapsed ? item.name : undefined}
                  style={item.highlight ? {
                    background: 'var(--accent-blue-soft)',
                    borderColor: 'var(--border-accent)',
                    border: '1px solid var(--border-accent)',
                  } : undefined}
                >
                  <Icon size={20} className="sidebar-link-icon" />
                  {!collapsed && <span>{item.name}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Collapse toggle */}
      <div style={{
        padding: 'var(--space-3)',
        borderTop: '1px solid var(--border-subtle)',
      }}>
        <button
          className="sidebar-link"
          onClick={() => setCollapsed(!collapsed)}
          style={{ width: '100%' }}
        >
          {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}

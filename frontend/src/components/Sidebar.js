import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { toggleSidebar } from '../store/uiSlice';

const icons = {
  log: (
    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
    </svg>
  ),
  history: (
    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
    </svg>
  ),
  dashboard: (
    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
    </svg>
  ),
};

export default function Sidebar({ activeView, setActiveView }) {
  const dispatch = useDispatch();
  const { sidebarOpen } = useSelector(s => s.ui);

  const navItems = [
    { id: 'log', label: 'Log Interaction', icon: icons.log },
    { id: 'history', label: 'Interaction History', icon: icons.history },
    { id: 'dashboard', label: 'Dashboard', icon: icons.dashboard },
  ];

  return (
    <aside className={`sidebar ${!sidebarOpen ? 'collapsed' : ''}`}>
      <div className="sidebar-logo">
        <div className="logo-icon">Rx</div>
        {sidebarOpen && (
          <div>
            <div className="logo-text">PharmaRep</div>
            <div className="logo-sub">HCP MODULE</div>
          </div>
        )}
      </div>

      <nav className="sidebar-nav">
        {sidebarOpen && <div className="nav-section-title">Navigation</div>}
        {navItems.map(item => (
          <div
            key={item.id}
            className={`nav-item ${activeView === item.id ? 'active' : ''}`}
            onClick={() => setActiveView(item.id)}
            title={!sidebarOpen ? item.label : undefined}
          >
            {item.icon}
            {sidebarOpen && item.label}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="user-avatar">JR</div>
          {sidebarOpen && (
            <div className="user-info">
              <div className="user-name">Jamie Ross</div>
              <div className="user-role">Field Sales Rep</div>
            </div>
          )}
        </div>
        <button
          className="btn btn-secondary btn-sm"
          style={{ width: '100%', marginTop: 8, justifyContent: 'center' }}
          onClick={() => dispatch(toggleSidebar())}
        >
          {sidebarOpen ? (
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7"/></svg>
          ) : (
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 19l7-7-7-7"/></svg>
          )}
          {sidebarOpen && 'Collapse'}
        </button>
      </div>
    </aside>
  );
}

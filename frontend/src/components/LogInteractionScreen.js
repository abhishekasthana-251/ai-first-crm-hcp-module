import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveTab } from '../store/uiSlice';
import LogForm from './LogForm';
import ChatInterface from './ChatInterface';
import InteractionPanel from './InteractionPanel';

export default function LogInteractionScreen() {
  const dispatch = useDispatch();
  const { activeTab } = useSelector(s => s.ui);
  const { list } = useSelector(s => s.interactions);

  return (
    <>
      {/* Topbar */}
      <div className="topbar">
        <div>
          <div className="topbar-title">Log Interaction</div>
          <div className="topbar-subtitle">Record HCP visits, calls & meetings</div>
        </div>
        <div className="topbar-actions">
          <div className="tab-switcher">
            <button
              className={`tab-btn ${activeTab === 'form' ? 'active' : ''}`}
              onClick={() => dispatch(setActiveTab('form'))}
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>
              </svg>
              Structured Form
            </button>
            <button
              className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
              onClick={() => dispatch(setActiveTab('chat'))}
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
              </svg>
              AI Chat
              <span className="ai-badge" style={{ padding: '1px 6px', fontSize: '10px' }}>AI</span>
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="content-area">
        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, overflow: 'hidden' }}>
          {activeTab === 'form' ? <LogForm /> : <ChatInterface />}
        </div>

        {/* Recent interactions sidebar */}
        <InteractionPanel interactions={list.slice(0, 20)} />
      </div>
    </>
  );
}

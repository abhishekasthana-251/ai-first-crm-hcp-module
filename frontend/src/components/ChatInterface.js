import React, { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { sendMessage, addUserMessage, clearChat } from '../store/chatSlice';
import { fetchInteractions } from '../store/interactionsSlice';

const SUGGESTIONS = [
  'Log a visit with Dr. Sarah Chen about Cardiomax',
  'Show me Dr. Patel\'s interaction history',
  'Generate a follow-up plan for Dr. Rodriguez',
  'Analyze territory performance',
  'Edit interaction #1 outcome to positive',
];

export default function ChatInterface() {
  const dispatch = useDispatch();
  const { messages, loading } = useSelector(s => s.chat);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || loading) return;
    setInput('');
    dispatch(addUserMessage(msg));

    const history = messages.map(m => ({ role: m.role, content: m.content }));
    await dispatch(sendMessage({ message: msg, history }));
    dispatch(fetchInteractions()); // Refresh list after agent action
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getActionLabel = (action) => {
    const labels = {
      log_interaction: '✦ Interaction Logged',
      edit_interaction: '✎ Interaction Edited',
      get_hcp_history: '📋 History Retrieved',
      generate_followup_plan: '🗓 Follow-up Plan Generated',
      analyze_territory_performance: '📊 Territory Analyzed',
    };
    return labels[action] || `⚡ ${action}`;
  };

  return (
    <div className="chat-container" style={{ height: '100%' }}>
      <div className="card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', boxShadow: '0 0 0 2px rgba(16,185,129,0.2)' }} />
          <span className="card-title">AI CRM Assistant</span>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 11, color: 'var(--text-3)' }}>gemma2-9b-it · LangGraph</span>
          <button className="btn btn-secondary btn-sm" onClick={() => dispatch(clearChat())}>Clear</button>
        </div>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 && (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>✦</div>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>AI CRM Assistant</div>
            <div style={{ fontSize: 13, color: 'var(--text-2)', maxWidth: 300, margin: '0 auto', lineHeight: 1.6 }}>
              I can log interactions, retrieve HCP histories, generate follow-up plans, and analyze territory performance — all in natural language.
            </div>
          </div>
        )}

        {messages.map(msg => (
          <div key={msg.id} className={`chat-msg ${msg.role}`}>
            <div className={`msg-avatar ${msg.role === 'assistant' ? 'ai' : 'user'}`}>
              {msg.role === 'assistant' ? '✦' : 'JR'}
            </div>
            <div>
              <div className={`msg-bubble ${msg.error ? 'error' : ''}`} style={msg.error ? { borderColor: 'var(--danger)', color: 'var(--danger)' } : {}}>
                {msg.content}
              </div>
              {msg.action_taken && (
                <div className="msg-action-tag">
                  {getActionLabel(msg.action_taken)}
                  {msg.interaction_id && <span style={{ color: 'var(--text-3)' }}>· ID #{msg.interaction_id}</span>}
                </div>
              )}
              <div style={{ fontSize: 10, color: 'var(--text-3)', marginTop: 3 }}>
                {new Date(msg.timestamp).toLocaleTimeString()}
              </div>
            </div>
          </div>
        ))}

        {loading && (
          <div className="chat-msg assistant">
            <div className="msg-avatar ai">✦</div>
            <div className="msg-bubble">
              <div className="typing-dots">
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick suggestions */}
      {messages.length === 0 && (
        <div className="chat-suggestions">
          {SUGGESTIONS.map((s, i) => (
            <button key={i} className="suggestion-chip" onClick={() => { setInput(s); inputRef.current?.focus(); }}>
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="chat-input-area">
        <textarea
          ref={inputRef}
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe an HCP interaction or ask me anything..."
          rows={1}
          disabled={loading}
        />
        <button
          className="btn btn-primary"
          onClick={handleSend}
          disabled={!input.trim() || loading}
          style={{ padding: '9px 16px', flexShrink: 0 }}
        >
          {loading ? <span className="spinner" /> : (
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchInteractions, deleteInteraction, setSelectedInteraction, setFormMode } from '../store/interactionsSlice';
import { setActiveView, setActiveTab, showNotification } from '../store/uiSlice';

const outcomeClass = (o) => {
  const map = { positive: 'outcome-positive', neutral: 'outcome-neutral', negative: 'outcome-negative', follow_up_required: 'outcome-follow_up_required' };
  return map[o] || 'outcome-neutral';
};

export default function InteractionHistory() {
  const dispatch = useDispatch();
  const { list, loading } = useSelector(s => s.interactions);
  const [search, setSearch] = useState('');
  const [filterOutcome, setFilterOutcome] = useState('');
  const [filterType, setFilterType] = useState('');

  const filtered = list.filter(i => {
    const matchSearch = !search || i.hcp_name?.toLowerCase().includes(search.toLowerCase()) || i.notes?.toLowerCase().includes(search.toLowerCase());
    const matchOutcome = !filterOutcome || i.outcome === filterOutcome;
    const matchType = !filterType || i.interaction_type === filterType;
    return matchSearch && matchOutcome && matchType;
  });

  const handleEdit = (interaction) => {
    dispatch(setSelectedInteraction(interaction));
    dispatch(setFormMode('edit'));
    dispatch(setActiveTab('form'));
    dispatch(setActiveView('log'));
  };

  const handleDelete = async (id) => {
    if (window.confirm('Delete this interaction?')) {
      await dispatch(deleteInteraction(id));
      dispatch(showNotification({ message: 'Interaction deleted', type: 'success' }));
    }
  };

  return (
    <>
      <div className="topbar">
        <div>
          <div className="topbar-title">Interaction History</div>
          <div className="topbar-subtitle">{filtered.length} of {list.length} interactions</div>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => dispatch(fetchInteractions())}>
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path d="M1 4v6h6M23 20v-6h-6"/><path d="M20.49 9A9 9 0 005.64 5.64L1 10m22 4l-4.64 4.36A9 9 0 013.51 15"/>
          </svg>
          Refresh
        </button>
      </div>

      <div style={{ padding: '16px 24px', background: 'var(--surface)', borderBottom: '1px solid var(--border)', display: 'flex', gap: 12 }}>
        <input
          className="list-search"
          style={{ maxWidth: 300 }}
          placeholder="Search HCP, notes..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="form-control" style={{ width: 160 }} value={filterOutcome} onChange={e => setFilterOutcome(e.target.value)}>
          <option value="">All Outcomes</option>
          <option value="positive">Positive</option>
          <option value="neutral">Neutral</option>
          <option value="negative">Negative</option>
          <option value="follow_up_required">Follow-up Required</option>
        </select>
        <select className="form-control" style={{ width: 160 }} value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="">All Types</option>
          <option value="visit">Visit</option>
          <option value="call">Call</option>
          <option value="email">Email</option>
          <option value="conference">Conference</option>
        </select>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        {loading && <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-3)' }}>Loading...</div>}
        {!loading && filtered.length === 0 && (
          <div className="empty-state">
            <svg width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1" viewBox="0 0 24 24">
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
            </svg>
            <h3>No interactions found</h3>
            <p>Adjust your filters or log your first interaction</p>
          </div>
        )}
        {!loading && filtered.length > 0 && (
          <table style={{ width: '100%', borderCollapse: 'collapse', background: 'var(--surface)', borderRadius: 'var(--radius)', overflow: 'hidden', boxShadow: 'var(--shadow-sm)' }}>
            <thead>
              <tr style={{ background: 'var(--bg)', borderBottom: '1px solid var(--border)' }}>
                {['ID', 'HCP', 'Type', 'Date', 'Outcome', 'Sentiment', 'Summary', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.5px', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, idx) => (
                <tr key={item.id} style={{ borderBottom: '1px solid var(--border)', background: idx % 2 === 0 ? 'var(--surface)' : 'var(--surface-2)' }}>
                  <td style={{ padding: '10px 16px', fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>#{item.id}</td>
                  <td style={{ padding: '10px 16px' }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{item.hcp_name}</div>
                  </td>
                  <td style={{ padding: '10px 16px', fontSize: 12, color: 'var(--text-2)', textTransform: 'capitalize' }}>{item.interaction_type}</td>
                  <td style={{ padding: '10px 16px', fontSize: 12, color: 'var(--text-2)', whiteSpace: 'nowrap' }}>
                    {item.date ? new Date(item.date).toLocaleDateString() : '—'}
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    <span className={`outcome-badge ${outcomeClass(item.outcome)}`}>{item.outcome?.replace(/_/g, ' ')}</span>
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    {item.sentiment_score !== null && item.sentiment_score !== undefined ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <div style={{ width: 50, height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden' }}>
                          <div style={{ width: `${item.sentiment_score * 100}%`, height: '100%', background: item.sentiment_score >= 0.7 ? 'var(--success)' : item.sentiment_score >= 0.4 ? 'var(--warning)' : 'var(--danger)', borderRadius: 2 }} />
                        </div>
                        <span style={{ fontSize: 11, fontWeight: 600, color: item.sentiment_score >= 0.7 ? 'var(--success)' : 'var(--text-2)' }}>{Math.round(item.sentiment_score * 100)}%</span>
                      </div>
                    ) : <span style={{ color: 'var(--text-3)', fontSize: 12 }}>—</span>}
                  </td>
                  <td style={{ padding: '10px 16px', maxWidth: 200 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.summary || item.notes || '—'}
                    </div>
                  </td>
                  <td style={{ padding: '10px 16px' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleEdit(item)} title="Edit">
                        <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      </button>
                      <button className="btn btn-sm" style={{ background: 'rgba(239,68,68,0.08)', color: 'var(--danger)', border: 'none' }} onClick={() => handleDelete(item.id)} title="Delete">
                        <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

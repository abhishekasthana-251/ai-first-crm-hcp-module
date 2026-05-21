import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';

export default function Dashboard() {
  const { list } = useSelector(s => s.interactions);
  const { list: hcps } = useSelector(s => s.hcps);

  const stats = useMemo(() => {
    const total = list.length;
    const positive = list.filter(i => i.outcome === 'positive').length;
    const followUps = list.filter(i => i.outcome === 'follow_up_required').length;
    const avgSentiment = list.filter(i => i.sentiment_score != null).reduce((sum, i) => sum + i.sentiment_score, 0) / Math.max(list.filter(i => i.sentiment_score != null).length, 1);

    const byType = list.reduce((acc, i) => { acc[i.interaction_type] = (acc[i.interaction_type] || 0) + 1; return acc; }, {});
    const byOutcome = list.reduce((acc, i) => { acc[i.outcome] = (acc[i.outcome] || 0) + 1; return acc; }, {});
    const byHCP = list.reduce((acc, i) => { acc[i.hcp_name] = (acc[i.hcp_name] || 0) + 1; return acc; }, {});
    const topHCPs = Object.entries(byHCP).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return { total, positive, followUps, avgSentiment, byType, byOutcome, topHCPs };
  }, [list]);

  const outcomePalette = {
    positive: 'var(--success)', neutral: 'var(--text-3)', negative: 'var(--danger)', follow_up_required: 'var(--warning)'
  };

  return (
    <>
      <div className="topbar">
        <div>
          <div className="topbar-title">Performance Dashboard</div>
          <div className="topbar-subtitle">Territory overview & AI insights</div>
        </div>
        <span className="ai-badge">Live Data</span>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: 24 }}>
        {/* Stats row */}
        <div className="stats-row" style={{ marginBottom: 20 }}>
          {[
            { label: 'Total Interactions', value: stats.total, sub: 'All time' },
            { label: 'Positive Outcomes', value: stats.positive, sub: `${stats.total ? Math.round(stats.positive/stats.total*100) : 0}% rate` },
            { label: 'Follow-ups Pending', value: stats.followUps, sub: 'Require action' },
            { label: 'Avg Sentiment', value: `${Math.round(stats.avgSentiment * 100)}%`, sub: 'AI score' },
            { label: 'HCPs Engaged', value: hcps.length, sub: 'In territory' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 2 }}>{s.sub}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
          {/* Outcome Distribution */}
          <div className="card">
            <div className="card-header"><span className="card-title">Outcome Distribution</span></div>
            <div className="card-body">
              {Object.entries(stats.byOutcome).length === 0 && <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No data yet</div>}
              {Object.entries(stats.byOutcome).map(([outcome, count]) => (
                <div key={outcome} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{outcome.replace(/_/g, ' ')}</span>
                    <span style={{ fontWeight: 700, color: outcomePalette[outcome] }}>{count}</span>
                  </div>
                  <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{
                      width: `${(count / stats.total) * 100}%`,
                      height: '100%',
                      background: outcomePalette[outcome] || 'var(--primary)',
                      borderRadius: 3,
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Interaction Types */}
          <div className="card">
            <div className="card-header"><span className="card-title">By Interaction Type</span></div>
            <div className="card-body">
              {Object.entries(stats.byType).length === 0 && <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No data yet</div>}
              {Object.entries(stats.byType).map(([type, count]) => (
                <div key={type} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span style={{ textTransform: 'capitalize', fontSize: 13, fontWeight: 500 }}>{type}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ width: 60, height: 4, background: 'var(--border)', borderRadius: 2 }}>
                      <div style={{ width: `${(count/stats.total)*100}%`, height: '100%', background: 'var(--primary)', borderRadius: 2 }} />
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700, minWidth: 20, textAlign: 'right' }}>{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Top HCPs */}
          <div className="card">
            <div className="card-header"><span className="card-title">Top Engaged HCPs</span></div>
            <div className="card-body">
              {stats.topHCPs.length === 0 && <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No data yet</div>}
              {stats.topHCPs.map(([name, count], idx) => (
                <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: idx === 0 ? 'rgba(0,87,255,0.12)' : 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'var(--primary)', flexShrink: 0 }}>
                    {idx + 1}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</div>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent activity */}
        {list.length > 0 && (
          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-header"><span className="card-title">Recent Activity</span></div>
            <div className="card-body" style={{ padding: 0 }}>
              {list.slice(0, 5).map(item => (
                <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 20px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm)', background: 'var(--bg)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
                    {item.interaction_type === 'visit' ? '🏥' : item.interaction_type === 'call' ? '📞' : item.interaction_type === 'email' ? '📧' : '📋'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{item.hcp_name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 400 }}>
                      {item.summary || item.notes}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className={`outcome-badge outcome-${item.outcome}`}>{item.outcome?.replace(/_/g, ' ')}</span>
                    <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 3 }}>
                      {item.date ? new Date(item.date).toLocaleDateString() : '—'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

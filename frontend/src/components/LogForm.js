import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { createInteraction, updateInteraction, fetchInteractions, clearSelected } from '../store/interactionsSlice';
import { showNotification } from '../store/uiSlice';
import api from '../api/api';

const INTERACTION_TYPES = ['visit', 'call', 'email', 'conference', 'webinar', 'other'];
const OUTCOMES = ['positive', 'neutral', 'negative', 'follow_up_required'];
const PRODUCTS = ['Cardiomax 10mg', 'Neurofix XR', 'OncoClear 200mg', 'RheumRelief', 'MetaboBalance', 'PainAway Pro'];

const defaultForm = {
  hcp_id: '',
  interaction_type: 'visit',
  date: new Date().toISOString().split('T')[0],
  duration_minutes: 30,
  location: '',
  products_discussed: '',
  objectives: '',
  notes: '',
  outcome: 'neutral',
  follow_up_date: '',
  follow_up_notes: '',
  samples_provided: '',
  materials_shared: '',
};

export default function LogForm() {
  const dispatch = useDispatch();
  const { list: hcps } = useSelector(s => s.hcps);
  const { selectedInteraction, formMode, loading } = useSelector(s => s.interactions);

  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);
  const [aiInsights, setAiInsights] = useState(null);
  const [analyzingAI, setAnalyzingAI] = useState(false);

  useEffect(() => {
    if (selectedInteraction && formMode === 'edit') {
      setForm({
        hcp_id: selectedInteraction.hcp_id || '',
        interaction_type: selectedInteraction.interaction_type || 'visit',
        date: selectedInteraction.date ? selectedInteraction.date.split('T')[0] : new Date().toISOString().split('T')[0],
        duration_minutes: selectedInteraction.duration_minutes || 30,
        location: selectedInteraction.location || '',
        products_discussed: selectedInteraction.products_discussed || '',
        objectives: selectedInteraction.objectives || '',
        notes: selectedInteraction.notes || '',
        outcome: selectedInteraction.outcome || 'neutral',
        follow_up_date: selectedInteraction.follow_up_date ? selectedInteraction.follow_up_date.split('T')[0] : '',
        follow_up_notes: selectedInteraction.follow_up_notes || '',
        samples_provided: selectedInteraction.samples_provided || '',
        materials_shared: selectedInteraction.materials_shared || '',
      });
      if (selectedInteraction.ai_insights) {
        try { setAiInsights(JSON.parse(selectedInteraction.ai_insights)); }
        catch { setAiInsights(null); }
      }
    } else {
      setForm(defaultForm);
      setAiInsights(null);
    }
  }, [selectedInteraction, formMode]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
  };

  const handleAnalyzeAI = async () => {
    if (!form.notes) return;
    setAnalyzingAI(true);
    try {
      const res = await api.post('/agent/chat', {
        message: `Analyze these interaction notes and give me AI insights: "${form.notes}". Products discussed: ${form.products_discussed || 'none'}. Outcome: ${form.outcome}.`,
        session_id: 'form_analysis',
        conversation_history: [],
      });
      // Try parse data from response
      if (res.data.data?.ai_insights) {
        setAiInsights(res.data.data.ai_insights);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzingAI(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.hcp_id) {
      dispatch(showNotification({ message: 'Please select an HCP', type: 'error' }));
      return;
    }
    setSaving(true);
    try {
      if (formMode === 'edit' && selectedInteraction) {
        await dispatch(updateInteraction({ id: selectedInteraction.id, data: form })).unwrap();
        dispatch(showNotification({ message: 'Interaction updated successfully!', type: 'success' }));
      } else {
        await dispatch(createInteraction(form)).unwrap();
        dispatch(showNotification({ message: 'Interaction logged successfully!', type: 'success' }));
        setForm(defaultForm);
        setAiInsights(null);
      }
      dispatch(fetchInteractions());
    } catch (err) {
      dispatch(showNotification({ message: 'Error saving interaction. Check API connection.', type: 'error' }));
    } finally {
      setSaving(false);
    }
  };

  const getSentimentColor = (score) => {
    if (score >= 0.7) return 'var(--success)';
    if (score >= 0.4) return 'var(--warning)';
    return 'var(--danger)';
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="card-title">{formMode === 'edit' ? `Edit Interaction #${selectedInteraction?.id}` : 'New Interaction'}</span>
          {formMode === 'edit' && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => dispatch(clearSelected())}>
              + New
            </button>
          )}
        </div>
        <span className="ai-badge">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>
          AI-Enhanced
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '20px' }}>
        <div className="form-grid">
          {/* HCP */}
          <div className="form-group full-width">
            <label className="form-label">HCP <span className="required">*</span></label>
            <select className="form-control" name="hcp_id" value={form.hcp_id} onChange={handleChange} required>
              <option value="">Select Healthcare Professional...</option>
              {hcps.map(h => (
                <option key={h.id} value={h.id}>
                  {h.name} — {h.specialty} | {h.institution} (Tier {h.tier})
                </option>
              ))}
            </select>
          </div>

          {/* Type & Date */}
          <div className="form-group">
            <label className="form-label">Interaction Type</label>
            <select className="form-control" name="interaction_type" value={form.interaction_type} onChange={handleChange}>
              {INTERACTION_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Date</label>
            <input type="date" className="form-control" name="date" value={form.date} onChange={handleChange} />
          </div>

          {/* Duration & Location */}
          <div className="form-group">
            <label className="form-label">Duration (minutes)</label>
            <input type="number" className="form-control" name="duration_minutes" value={form.duration_minutes} onChange={handleChange} min="5" max="480" />
          </div>
          <div className="form-group">
            <label className="form-label">Location</label>
            <input type="text" className="form-control" name="location" value={form.location} onChange={handleChange} placeholder="e.g. Office, Hospital, Virtual" />
          </div>

          {/* Objectives */}
          <div className="form-group full-width">
            <label className="form-label">Objectives</label>
            <input type="text" className="form-control" name="objectives" value={form.objectives} onChange={handleChange} placeholder="What were the goals of this interaction?" />
          </div>

          {/* Products */}
          <div className="form-group full-width">
            <label className="form-label">Products Discussed</label>
            <select className="form-control" name="products_discussed" value={form.products_discussed} onChange={handleChange}>
              <option value="">Select product(s)...</option>
              {PRODUCTS.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          {/* Notes */}
          <div className="form-group full-width">
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Interaction Notes <span className="required">*</span></span>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleAnalyzeAI}
                disabled={!form.notes || analyzingAI}
                style={{ textTransform: 'none', fontSize: 11 }}
              >
                {analyzingAI ? <span className="spinner" style={{ width: 10, height: 10, borderTopColor: 'var(--primary)', borderColor: 'var(--border)' }} /> : '✦'}
                {analyzingAI ? 'Analyzing...' : 'AI Analyze'}
              </button>
            </label>
            <textarea
              className="form-control"
              name="notes"
              value={form.notes}
              onChange={handleChange}
              placeholder="Describe the interaction in detail. The AI will automatically generate a summary, extract key topics, and score sentiment..."
              rows={5}
              required
            />
          </div>

          {/* Outcome & Samples */}
          <div className="form-group">
            <label className="form-label">Outcome</label>
            <select className="form-control" name="outcome" value={form.outcome} onChange={handleChange}>
              {OUTCOMES.map(o => (
                <option key={o} value={o}>{o.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Samples Provided</label>
            <input type="text" className="form-control" name="samples_provided" value={form.samples_provided} onChange={handleChange} placeholder="e.g. Cardiomax 10mg x2" />
          </div>

          {/* Follow-up */}
          <div className="form-group">
            <label className="form-label">Follow-up Date</label>
            <input type="date" className="form-control" name="follow_up_date" value={form.follow_up_date} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label className="form-label">Materials Shared</label>
            <input type="text" className="form-control" name="materials_shared" value={form.materials_shared} onChange={handleChange} placeholder="Brochures, studies shared" />
          </div>

          <div className="form-group full-width">
            <label className="form-label">Follow-up Notes</label>
            <textarea className="form-control" name="follow_up_notes" value={form.follow_up_notes} onChange={handleChange} placeholder="Actions to take at the next interaction..." rows={2} />
          </div>
        </div>

        {/* AI Insights */}
        {aiInsights && (
          <div className="ai-insights">
            <div className="ai-insights-title">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/></svg>
              AI Analysis Results
            </div>
            {aiInsights.summary && (
              <p style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 10, lineHeight: 1.6 }}>{aiInsights.summary}</p>
            )}
            {aiInsights.key_topics?.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', marginBottom: 4 }}>KEY TOPICS</div>
                <div className="insight-row">
                  {aiInsights.key_topics.map((t, i) => <span key={i} className="insight-chip">{t}</span>)}
                </div>
              </div>
            )}
            {aiInsights.action_items?.length > 0 && (
              <div style={{ marginBottom: 8 }}>
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-3)', marginBottom: 4 }}>ACTION ITEMS</div>
                {aiInsights.action_items.map((a, i) => (
                  <div key={i} style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 3, display: 'flex', gap: 6 }}>
                    <span style={{ color: 'var(--primary)' }}>→</span> {a}
                  </div>
                ))}
              </div>
            )}
            {aiInsights.sentiment_score !== undefined && (
              <div className="sentiment-bar-wrap">
                <div className="sentiment-label">
                  <span>Sentiment Analysis</span>
                  <span style={{ color: getSentimentColor(aiInsights.sentiment_score), fontWeight: 700 }}>
                    {Math.round(aiInsights.sentiment_score * 100)}%
                  </span>
                </div>
                <div className="sentiment-bar">
                  <div className="sentiment-fill" style={{ width: `${aiInsights.sentiment_score * 100}%`, background: getSentimentColor(aiInsights.sentiment_score) }} />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="form-actions" style={{ padding: '12px 20px' }}>
        <button type="button" className="btn btn-secondary" onClick={() => { setForm(defaultForm); setAiInsights(null); dispatch(clearSelected()); }}>
          Reset
        </button>
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? <span className="spinner" /> : (
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
          )}
          {formMode === 'edit' ? 'Save Changes' : 'Log Interaction'}
        </button>
      </div>
    </form>
  );

  
}

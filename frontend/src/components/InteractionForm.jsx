import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import {
  updateForm,
  setHistory,
  resetForm,
  setSelectedInteraction,
} from '../store/slices/interactionSlice';
import axios from 'axios';

const API = 'http://localhost:8000';

const INTERACTION_TYPES = ['Meeting', 'Call', 'Conference', 'Email', 'Virtual'];

const SentimentOption = ({ value, label, emoji, current, onChange }) => {
  const active = current === value;
  const colors = {
    Positive: { active: '#059669', bg: '#ecfdf5', border: '#059669' },
    Neutral:  { active: '#d97706', bg: '#fffbeb', border: '#d97706' },
    Negative: { active: '#dc2626', bg: '#fef2f2', border: '#dc2626' },
  };
  const c = colors[value];
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 12px',
        borderRadius: 99,
        border: `1.5px solid ${active ? c.border : '#e2e8f0'}`,
        background: active ? c.bg : '#fff',
        cursor: 'pointer',
        fontSize: 13,
        fontWeight: active ? 600 : 400,
        color: active ? c.active : '#64748b',
        transition: 'all .15s',
        userSelect: 'none',
      }}
    >
      <input
        type="radio"
        name="sentiment"
        value={value}
        checked={active}
        onChange={() => onChange(value)}
        style={{ display: 'none' }}
      />
      <span>{emoji}</span>
      {label}
    </label>
  );
};

const InteractionCard = ({ item, onEdit, onDelete }) => {
  const sentimentStyles = {
    Positive: 'badge-positive',
    Negative: 'badge-negative',
    Neutral: 'badge-neutral',
  };
  return (
    <div
      className="card fade-in"
      style={{ padding: '14px 16px', marginBottom: 10, cursor: 'pointer' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
        <div>
          <p style={{ fontWeight: 700, fontSize: 14, margin: 0 }}>{item.hcp_name_snapshot}</p>
          <p style={{ color: '#2563eb', fontSize: 12, fontWeight: 600, margin: '2px 0 0' }}>{item.topic}</p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
          <span style={{ fontSize: 11, color: '#94a3b8', background: '#f1f5f9', padding: '2px 8px', borderRadius: 99 }}>
            {new Date(item.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
          {item.interaction_type && (
            <span style={{ fontSize: 11, color: '#64748b', fontWeight: 500 }}>{item.interaction_type}</span>
          )}
        </div>
      </div>

      <p style={{ fontSize: 12.5, color: '#475569', margin: '0 0 10px', lineHeight: 1.5 }}>
        {item.notes?.length > 120 ? item.notes.slice(0, 120) + '…' : item.notes}
      </p>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className={`badge ${sentimentStyles[item.sentiment] || 'badge-neutral'}`}>
          {item.sentiment === 'Positive' ? '😊' : item.sentiment === 'Negative' ? '😟' : '😐'} {item.sentiment || 'Neutral'}
        </span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            id={`edit-interaction-${item.id}`}
            onClick={() => onEdit(item)}
            className="btn btn-ghost"
            style={{ padding: '4px 10px', fontSize: 12 }}
          >
            ✏️ Edit
          </button>
          <button
            id={`delete-interaction-${item.id}`}
            onClick={() => onDelete(item.id)}
            className="btn btn-danger"
            style={{ padding: '4px 10px', fontSize: 12 }}
          >
            🗑️
          </button>
        </div>
      </div>
    </div>
  );
};

const InteractionForm = ({ activeTab = 'form' }) => {
  const dispatch = useDispatch();
  const { formData, history, selectedInteraction } = useSelector((state) => state.interaction);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', msg }

  const isEditMode = !!selectedInteraction;

  useEffect(() => { fetchHistory(); }, []);

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API}/api/interactions`);
      dispatch(setHistory(res.data));
    } catch (err) {
      console.error('Failed to fetch history:', err);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    dispatch(updateForm({ [name]: value }));
  };

  const handleSentimentChange = (val) => {
    dispatch(updateForm({ sentiment: val }));
  };

  const showFeedback = (type, msg) => {
    setFeedback({ type, msg });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      if (isEditMode) {
        await axios.put(`${API}/api/interactions/${selectedInteraction.id}`, formData);
        showFeedback('success', `Interaction #${selectedInteraction.id} updated successfully.`);
      } else {
        await axios.post(`${API}/api/interactions`, formData);
        showFeedback('success', 'Interaction logged successfully!');
      }
      dispatch(resetForm());
      await fetchHistory();
    } catch (err) {
      console.error('Failed to save interaction:', err);
      showFeedback('error', 'Failed to save. Is the backend running?');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm(`Delete interaction #${id}?`)) return;
    try {
      await axios.delete(`${API}/api/interactions/${id}`);
      showFeedback('success', `Interaction #${id} deleted.`);
      await fetchHistory();
    } catch {
      showFeedback('error', 'Delete failed.');
    }
  };

  const handleEdit = (item) => {
    dispatch(setSelectedInteraction(item));
    // Scroll to top of form
    document.getElementById('interaction-form-top')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', background: '#f8fafc' }}>
      {/* Edit mode banner */}
      {isEditMode && (
        <div
          style={{
            background: '#ede9fe',
            borderBottom: '1px solid #c4b5fd',
            padding: '8px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600, color: '#7c3aed' }}>
            ✏️ Editing Interaction #{selectedInteraction.id} — {selectedInteraction.hcp_name_snapshot}
          </span>
          <button
            onClick={() => dispatch(resetForm())}
            className="btn btn-ghost"
            style={{ padding: '3px 10px', fontSize: 12 }}
          >
            Cancel
          </button>
        </div>
      )}

      {/* Feedback toast */}
      {feedback && (
        <div
          className="fade-in"
          style={{
            margin: '12px 20px 0',
            padding: '10px 16px',
            borderRadius: 8,
            background: feedback.type === 'success' ? '#ecfdf5' : '#fef2f2',
            border: `1px solid ${feedback.type === 'success' ? '#86efac' : '#fca5a5'}`,
            color: feedback.type === 'success' ? '#059669' : '#dc2626',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {feedback.type === 'success' ? '✅' : '❌'} {feedback.msg}
        </div>
      )}

      {/* ──── FORM TAB ──── */}
      {activeTab === 'form' && (
      <div id="interaction-form-top" style={{ padding: '20px 20px 0' }}>
        <form onSubmit={handleSave}>
          {/* ---- Row 1: HCP Name + Interaction Type ---- */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <label className="form-label" htmlFor="hcp-name-input">HCP Name</label>
              <input
                id="hcp-name-input"
                className="form-input"
                type="text"
                name="hcp_name_snapshot"
                value={formData.hcp_name_snapshot}
                onChange={handleChange}
                placeholder="Search or select HCP…"
                required
              />
            </div>
            <div>
              <label className="form-label" htmlFor="interaction-type-select">Interaction Type</label>
              <select
                id="interaction-type-select"
                className="form-select"
                name="interaction_type"
                value={formData.interaction_type}
                onChange={handleChange}
              >
                {INTERACTION_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {/* ---- Row 2: Topic ---- */}
          <div style={{ marginBottom: 14 }}>
            <label className="form-label" htmlFor="topic-input">Topics Discussed</label>
            <input
              id="topic-input"
              className="form-input"
              type="text"
              name="topic"
              value={formData.topic}
              onChange={handleChange}
              placeholder="e.g., OncoBoost Phase III Results, CardioMax Titration…"
              required
            />
          </div>

          {/* ---- Row 3: Attendees ---- */}
          <div style={{ marginBottom: 14 }}>
            <label className="form-label" htmlFor="attendees-input">Attendees</label>
            <input
              id="attendees-input"
              className="form-input"
              type="text"
              name="attendees"
              value={formData.attendees}
              onChange={handleChange}
              placeholder="Enter names or search…"
            />
          </div>

          {/* ---- Row 4: Notes ---- */}
          <div style={{ marginBottom: 14 }}>
            <label className="form-label" htmlFor="notes-textarea">Interaction Notes</label>
            <textarea
              id="notes-textarea"
              className="form-textarea"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={4}
              placeholder="Enter key discussion points…"
              required
            />
          </div>

          {/* ---- Row 5: Outcomes ---- */}
          <div style={{ marginBottom: 14 }}>
            <label className="form-label" htmlFor="outcomes-textarea">Outcomes</label>
            <textarea
              id="outcomes-textarea"
              className="form-textarea"
              name="outcomes"
              value={formData.outcomes}
              onChange={handleChange}
              rows={2}
              placeholder="Key outcomes or agreements…"
            />
          </div>

          {/* ---- Row 6: Follow-up Actions ---- */}
          <div style={{ marginBottom: 14 }}>
            <label className="form-label" htmlFor="followup-textarea">Follow-up Actions</label>
            <textarea
              id="followup-textarea"
              className="form-textarea"
              name="follow_up_actions"
              value={formData.follow_up_actions}
              onChange={handleChange}
              rows={2}
              placeholder="Enter next steps or tasks…"
            />
          </div>

          {/* ---- Row 7: Sentiment ---- */}
          <div style={{ marginBottom: 20 }}>
            <label className="form-label">Observed / Inferred HCP Sentiment</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <SentimentOption value="Positive" label="Positive" emoji="😊" current={formData.sentiment} onChange={handleSentimentChange} />
              <SentimentOption value="Neutral"  label="Neutral"  emoji="😐" current={formData.sentiment} onChange={handleSentimentChange} />
              <SentimentOption value="Negative" label="Negative" emoji="😟" current={formData.sentiment} onChange={handleSentimentChange} />
            </div>
          </div>

          {/* ---- Action buttons ---- */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingBottom: 8 }}>
            <button
              type="button"
              id="clear-form-btn"
              onClick={() => dispatch(resetForm())}
              className="btn btn-ghost"
            >
              Clear
            </button>
            <button
              type="submit"
              id="save-interaction-btn"
              disabled={isSaving}
              className="btn btn-primary"
            >
              {isSaving
                ? 'Saving…'
                : isEditMode
                ? '✏️ Update Interaction'
                : '💾 Log Interaction'}
            </button>
          </div>
        </form>
      </div>
      )}

      {/* ──── HISTORY TAB ──── */}
      {activeTab === 'history' && (
      <div style={{ padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ fontWeight: 700, fontSize: 14, margin: 0 }}>
            Recent Interactions
            <span
              style={{
                marginLeft: 8,
                background: '#eff6ff',
                color: '#2563eb',
                fontSize: 11,
                fontWeight: 700,
                padding: '1px 7px',
                borderRadius: 99,
              }}
            >
              {history.length}
            </span>
          </h3>
          <button
            id="refresh-history-btn"
            onClick={fetchHistory}
            className="btn btn-ghost"
            style={{ padding: '4px 10px', fontSize: 12 }}
          >
            🔄 Refresh
          </button>
        </div>

        {history.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: '32px 0',
              color: '#94a3b8',
              fontSize: 13,
            }}
          >
            <p style={{ fontSize: 28, margin: '0 0 8px' }}>📋</p>
            <p style={{ margin: 0 }}>No interactions logged yet.<br />Use the form above or chat with PharmAI.</p>
          </div>
        ) : (
          history.map((item) => (
            <InteractionCard
              key={item.id}
              item={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>
      )}
    </div>
  );
};

export default InteractionForm;

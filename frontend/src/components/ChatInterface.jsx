import React, { useState, useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { addMessage, setLoading, clearMessages } from '../store/slices/chatSlice';
import { setHistory } from '../store/slices/interactionSlice';
import axios from 'axios';

const API = 'http://localhost:8000';

const EXAMPLE_PROMPTS = [
  "I met Dr. Patel today about OncoBoost. She was very enthusiastic about the Phase III results. Schedule a follow-up to send her the full trial PDF.",
  "Edit interaction 1 — update the notes to say she also asked about combination therapy.",
  "What's the history for Dr. Chen?",
  "Tell me about OncoBoost efficacy data.",
  "Schedule a follow-up for interaction 2 to send the CardioMax titration protocol.",
];

const TOOL_LABELS = {
  log_interaction: { label: 'log_interaction', icon: '📋', color: '#2563eb', bg: '#eff6ff' },
  edit_interaction: { label: 'edit_interaction', icon: '✏️', color: '#7c3aed', bg: '#ede9fe' },
  get_hcp_history: { label: 'get_hcp_history', icon: '🔍', color: '#0891b2', bg: '#ecfeff' },
  schedule_follow_up: { label: 'schedule_follow_up', icon: '📅', color: '#059669', bg: '#ecfdf5' },
  search_product_info: { label: 'search_product_info', icon: '💊', color: '#d97706', bg: '#fffbeb' },
};

// Minimal markdown bold renderer
function renderText(text) {
  if (!text) return null;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return <span key={i}>{part}</span>;
  });
}

const ToolPill = ({ toolName }) => {
  const info = TOOL_LABELS[toolName] || { label: toolName, icon: '🔧', color: '#64748b', bg: '#f1f5f9' };
  return (
    <div
      className="tool-pill"
      style={{ background: info.bg, color: info.color }}
    >
      <span>{info.icon}</span>
      <span>Tool used: {info.label}</span>
    </div>
  );
};

const ExtractedDataCard = ({ data, toolName }) => {
  if (!data || Object.keys(data).length === 0) return null;

  const label = TOOL_LABELS[toolName];
  const borderColor = label?.color || '#e2e8f0';

  const fieldLabels = {
    hcp_name: 'HCP Name',
    topic: 'Topic',
    notes: 'Notes',
    sentiment: 'Sentiment',
    interaction_type: 'Type',
    attendees: 'Attendees',
    outcomes: 'Outcomes',
    follow_up_actions: 'Follow-up',
    interaction_id: 'Interaction ID',
    task: 'Task',
    query: 'Query',
    hcp_name_partial: 'HCP Name',
  };

  return (
    <div
      style={{
        marginTop: 8,
        padding: '10px 12px',
        borderRadius: 8,
        background: '#f8fafc',
        border: `1.5px solid ${borderColor}22`,
        fontSize: 12,
      }}
    >
      <p style={{ fontWeight: 700, marginBottom: 6, color: borderColor, fontSize: 11 }}>
        EXTRACTED DATA
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {Object.entries(data).map(([k, v]) =>
          v ? (
            <div key={k} style={{ display: 'flex', gap: 6 }}>
              <span style={{ color: '#94a3b8', minWidth: 90 }}>{fieldLabels[k] || k}:</span>
              <span style={{ color: '#0f172a', fontWeight: 500, wordBreak: 'break-word' }}>
                {String(v)}
              </span>
            </div>
          ) : null
        )}
      </div>
    </div>
  );
};

const ChatInterface = () => {
  const [input, setInput] = useState('');
  const { messages, isLoading } = useSelector((state) => state.chat);
  const dispatch = useDispatch();
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () =>
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

  useEffect(() => { scrollToBottom(); }, [messages]);

  const refreshHistory = async () => {
    try {
      const res = await axios.get(`${API}/api/interactions`);
      dispatch(setHistory(res.data));
    } catch (_) {}
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;

    dispatch(addMessage({ sender: 'user', text, toolUsed: null, extractedData: null }));
    setInput('');
    dispatch(setLoading(true));

    try {
      const res = await axios.post(`${API}/api/chat`, { message: text });
      const { response, tool_used, extracted_data } = res.data;
      dispatch(addMessage({ sender: 'bot', text: response, toolUsed: tool_used, extractedData: extracted_data }));

      // If agent logged something, refresh the history panel
      if (tool_used === 'log_interaction' || tool_used === 'edit_interaction') {
        await refreshHistory();
      }
    } catch (err) {
      console.error('Chat error:', err);
      dispatch(
        addMessage({
          sender: 'bot',
          text: '❌ Sorry, I encountered an error connecting to the backend. Is the FastAPI server running on port 8000?',
          toolUsed: null,
          extractedData: null,
        })
      );
    } finally {
      dispatch(setLoading(false));
      inputRef.current?.focus();
    }
  };

  const handleExampleClick = (prompt) => {
    setInput(prompt);
    inputRef.current?.focus();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      {/* Messages area */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {messages.map((msg, i) => (
          <div
            key={i}
            className="fade-in"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start',
            }}
          >
            {/* Tool pill above bot message */}
            {msg.sender === 'bot' && msg.toolUsed && (
              <ToolPill toolName={msg.toolUsed} />
            )}

            <div className={msg.sender === 'user' ? 'bubble-user' : 'bubble-bot'}>
              {msg.text.split('\n').map((line, li) => (
                <p key={li} style={{ margin: li > 0 ? '4px 0 0' : 0 }}>
                  {renderText(line)}
                </p>
              ))}
            </div>

            {/* Extracted data card */}
            {msg.sender === 'bot' && msg.extractedData && (
              <div style={{ maxWidth: '85%' }}>
                <ExtractedDataCard data={msg.extractedData} toolName={msg.toolUsed} />
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {isLoading && (
          <div className="fade-in" style={{ display: 'flex', alignItems: 'flex-start' }}>
            <div className="bubble-bot" style={{ padding: '12px 16px' }}>
              <div className="dot-flashing" style={{ display: 'flex', gap: 4 }}>
                <span /><span /><span />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Example prompts */}
      {messages.length <= 1 && (
        <div style={{ padding: '0 20px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <p style={{ fontSize: 11, fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 2 }}>
            Try an example
          </p>
          {EXAMPLE_PROMPTS.slice(0, 3).map((p, i) => (
            <button
              key={i}
              onClick={() => handleExampleClick(p)}
              style={{
                textAlign: 'left',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: '7px 12px',
                fontSize: 12,
                color: '#475569',
                cursor: 'pointer',
                transition: 'background .1s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#eff6ff'}
              onMouseLeave={e => e.currentTarget.style.background = '#f8fafc'}
            >
              {p.length > 80 ? p.slice(0, 80) + '…' : p}
            </button>
          ))}
        </div>
      )}

      {/* Input bar */}
      <form
        onSubmit={handleSend}
        style={{
          display: 'flex',
          gap: 8,
          padding: '12px 16px',
          borderTop: '1px solid #e2e8f0',
          background: '#fff',
        }}
      >
        <input
          ref={inputRef}
          id="chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Describe your HCP interaction or ask PharmAI..."
          disabled={isLoading}
          style={{
            flex: 1,
            border: '1.5px solid #e2e8f0',
            borderRadius: 8,
            padding: '9px 14px',
            fontSize: 13.5,
            fontFamily: 'inherit',
            outline: 'none',
            transition: 'border-color .15s',
            color: '#0f172a',
          }}
          onFocus={e => e.target.style.borderColor = '#2563eb'}
          onBlur={e => e.target.style.borderColor = '#e2e8f0'}
        />
        <button
          type="submit"
          id="chat-send-btn"
          disabled={isLoading || !input.trim()}
          className="btn btn-primary"
          style={{ borderRadius: 8, padding: '9px 18px' }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="22" y1="2" x2="11" y2="13"/>
            <polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
          Send
        </button>
      </form>
    </div>
  );
};

export default ChatInterface;

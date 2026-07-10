import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { addMessage, setLoading } from '../store/slices/chatSlice';
import { setHistory } from '../store/slices/interactionSlice';
import axios from 'axios';

const API = 'http://localhost:8000';

const TOOLS = [
  {
    id: 'log_interaction',
    name: 'log_interaction',
    icon: '📋',
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    title: 'Log Interaction',
    description:
      'Captures interaction data (HCP name, topic, notes, sentiment, outcomes) using the LLM for entity extraction and summarisation, then persists to the database.',
    demo: "I just met Dr. Sara Mitchell at the AAN conference. She was very enthusiastic about NeuraCalm for fibromyalgia patients and wants the full prescribing information. Let's follow up to add her to the advisory board invite list.",
  },
  {
    id: 'edit_interaction',
    name: 'edit_interaction',
    icon: '✏️',
    color: '#7c3aed',
    bg: '#ede9fe',
    border: '#c4b5fd',
    title: 'Edit Interaction',
    description:
      'Modifies an existing logged interaction in the CRM. Allows the rep to correct notes, update sentiment, or add outcomes after the fact. Only specified fields are updated.',
    demo: 'Edit interaction 1 — update the notes to also mention that Dr. Patel is interested in combination therapy with OncoBoost and wants to see real-world evidence data.',
  },
  {
    id: 'get_hcp_history',
    name: 'get_hcp_history',
    icon: '🔍',
    color: '#0891b2',
    bg: '#ecfeff',
    border: '#a5f3fc',
    title: 'Get HCP History',
    description:
      'Retrieves the 5 most recent interactions for an HCP to give the agent (and rep) context before a new visit or while answering questions about relationship history.',
    demo: 'What is the interaction history for Dr. Aisha Patel?',
  },
  {
    id: 'schedule_follow_up',
    name: 'schedule_follow_up',
    icon: '📅',
    color: '#059669',
    bg: '#ecfdf5',
    border: '#86efac',
    title: 'Schedule Follow-Up',
    description:
      'Creates a follow-up task linked to a specific interaction ID. Tracks pending next steps like sending documents, booking next visits, or adding HCPs to programme lists.',
    demo: 'For interaction 1, please schedule a follow-up to send Dr. Patel the full KEYNOTE-X Phase III publication PDF this week.',
  },
  {
    id: 'search_product_info',
    name: 'search_product_info',
    icon: '💊',
    color: '#d97706',
    bg: '#fffbeb',
    border: '#fcd34d',
    title: 'Search Product Info',
    description:
      'Queries the internal pharmaceutical product knowledge base for drug information, clinical trial results, side effect profiles, dosing, and contraindications.',
    demo: 'Tell me about the efficacy and dosing for OncoBoost. The HCP asked about the ORR from the Phase III trial.',
  },
];

const ToolsDemo = ({ onTabSwitch }) => {
  const dispatch = useDispatch();
  const [runningTool, setRunningTool] = useState(null);
  const [results, setResults] = useState({});

  const runDemo = async (tool) => {
    setRunningTool(tool.id);
    dispatch(setLoading(true));

    try {
      const res = await axios.post(`${API}/api/chat`, { message: tool.demo });
      const { response, tool_used, extracted_data } = res.data;

      setResults((prev) => ({ ...prev, [tool.id]: { response, tool_used, extracted_data } }));

      // Also inject into chat history
      dispatch(addMessage({ sender: 'user', text: `[Demo] ${tool.demo}`, toolUsed: null, extractedData: null }));
      dispatch(addMessage({ sender: 'bot', text: response, toolUsed: tool_used, extractedData: extracted_data }));

      if (tool_used === 'log_interaction' || tool_used === 'edit_interaction') {
        const histRes = await axios.get(`${API}/api/interactions`);
        dispatch(setHistory(histRes.data));
      }
    } catch (err) {
      setResults((prev) => ({
        ...prev,
        [tool.id]: { response: '❌ Error — is the backend running on port 8000?', tool_used: null, extracted_data: null },
      }));
    } finally {
      setRunningTool(null);
      dispatch(setLoading(false));
    }
  };

  return (
    <div style={{ padding: '20px', overflowY: 'auto', flex: 1 }}>
      <p style={{ fontSize: 13, color: '#64748b', marginBottom: 20, lineHeight: 1.6 }}>
        The PharmAI LangGraph agent exposes <strong>5 tools</strong> for pharmaceutical sales activities.
        Click <strong>Run Demo</strong> on any tool to send a pre-written prompt to the live agent and see it work.
        Results also appear in the <strong>AI Assistant</strong> chat tab.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {TOOLS.map((tool) => {
          const result = results[tool.id];
          const isRunning = runningTool === tool.id;

          return (
            <div
              key={tool.id}
              className="card fade-in"
              style={{ padding: '16px 18px', borderLeft: `4px solid ${tool.color}` }}
            >
              {/* Tool header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span
                    style={{
                      fontSize: 22,
                      width: 40, height: 40,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: tool.bg,
                      border: `1px solid ${tool.border}`,
                      borderRadius: 10,
                    }}
                  >
                    {tool.icon}
                  </span>
                  <div>
                    <p style={{ margin: 0, fontWeight: 700, fontSize: 14, color: '#0f172a' }}>{tool.title}</p>
                    <code
                      style={{
                        fontSize: 11,
                        background: tool.bg,
                        color: tool.color,
                        padding: '1px 7px',
                        borderRadius: 99,
                        fontWeight: 600,
                      }}
                    >
                      {tool.name}
                    </code>
                  </div>
                </div>
                <button
                  id={`demo-${tool.id}-btn`}
                  onClick={() => runDemo(tool)}
                  disabled={!!runningTool}
                  className="btn btn-primary"
                  style={{ background: tool.color, padding: '6px 14px', fontSize: 12, flexShrink: 0 }}
                >
                  {isRunning ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className="dot-flashing" style={{ display: 'inline-flex', gap: 3 }}>
                        <span style={{ width: 5, height: 5 }} />
                        <span style={{ width: 5, height: 5 }} />
                        <span style={{ width: 5, height: 5 }} />
                      </span>
                      Running…
                    </span>
                  ) : (
                    '▶ Run Demo'
                  )}
                </button>
              </div>

              {/* Description */}
              <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.6, margin: '0 0 10px' }}>
                {tool.description}
              </p>

              {/* Demo prompt preview */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  padding: '8px 12px',
                  fontSize: 12,
                  color: '#64748b',
                  marginBottom: result ? 10 : 0,
                  fontStyle: 'italic',
                }}
              >
                <span style={{ fontWeight: 700, fontStyle: 'normal', color: '#94a3b8', fontSize: 10, textTransform: 'uppercase', letterSpacing: '.04em' }}>Demo prompt: </span>
                {tool.demo}
              </div>

              {/* Result */}
              {result && (
                <div
                  className="fade-in"
                  style={{
                    background: tool.bg,
                    border: `1px solid ${tool.border}`,
                    borderRadius: 8,
                    padding: '10px 12px',
                    fontSize: 12.5,
                    color: '#0f172a',
                    lineHeight: 1.5,
                  }}
                >
                  <p style={{ fontWeight: 700, fontSize: 11, color: tool.color, textTransform: 'uppercase', letterSpacing: '.04em', margin: '0 0 4px' }}>
                    ✅ Agent Response
                  </p>
                  <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{result.response}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ToolsDemo;

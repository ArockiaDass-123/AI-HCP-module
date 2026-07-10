import React, { useState } from 'react';
import ChatInterface from './components/ChatInterface';
import InteractionForm from './components/InteractionForm';
import ToolsDemo from './components/ToolsDemo';

const NAV_LINKS = ['Log Interaction', 'My Interactions', 'HCP Directory'];

const LogoIcon = () => (
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
    <rect width="28" height="28" rx="8" fill="#2563eb" />
    <path d="M7 14h4l2-6 3 12 2-6h3" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function App() {
  const [activeNav, setActiveNav] = useState('Log Interaction');
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'tools'
  const [formTab, setFormTab] = useState('form'); // 'form' | 'history'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: '#f0f4f8' }}>
      {/* ── Top Navigation Bar ── */}
      <header className="topnav">
        <LogoIcon />
        <div style={{ marginLeft: 4 }}>
          <span style={{ fontWeight: 800, fontSize: 15, color: '#0f172a', letterSpacing: '-0.02em' }}>
            PharmCRM
          </span>
          <span
            style={{
              marginLeft: 6,
              fontSize: 10,
              fontWeight: 700,
              background: '#eff6ff',
              color: '#2563eb',
              padding: '1px 7px',
              borderRadius: 99,
              letterSpacing: '.04em',
              textTransform: 'uppercase',
            }}
          >
            HCP Module
          </span>
        </div>

        <nav style={{ display: 'flex', gap: 2, marginLeft: 32 }}>
          {NAV_LINKS.map((link) => (
            <button
              key={link}
              onClick={() => setActiveNav(link)}
              style={{
                background: activeNav === link ? '#eff6ff' : 'transparent',
                color: activeNav === link ? '#2563eb' : '#64748b',
                border: 'none',
                borderRadius: 6,
                padding: '6px 14px',
                fontSize: 13,
                fontWeight: activeNav === link ? 600 : 400,
                fontFamily: 'inherit',
                cursor: 'pointer',
                transition: 'all .15s',
              }}
            >
              {link}
            </button>
          ))}
        </nav>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 10px',
              background: '#ecfdf5',
              borderRadius: 99,
              border: '1px solid #86efac',
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#059669', display: 'inline-block' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#059669' }}>PharmAI Active</span>
          </div>
          <div
            style={{
              width: 34, height: 34,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 700, fontSize: 14,
            }}
          >
            SR
          </div>
        </div>
      </header>

      {/* ── Page header ── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 60%, #7c3aed 100%)',
          padding: '18px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h1 style={{ margin: 0, color: '#fff', fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>
            Log HCP Interaction
          </h1>
          <p style={{ margin: '3px 0 0', color: 'rgba(255,255,255,.7)', fontSize: 13 }}>
            AI-assisted interaction capture for field representatives
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ color: 'rgba(255,255,255,.6)', fontSize: 12 }}>Powered by</span>
          <span
            style={{
              background: 'rgba(255,255,255,.15)',
              border: '1px solid rgba(255,255,255,.25)',
              borderRadius: 99,
              padding: '3px 10px',
              color: '#fff',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            LangGraph + Groq LLM
          </span>
        </div>
      </div>

      {/* ── Main Split Layout ── */}
      <main
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 16,
          padding: '16px',
          maxWidth: 1440,
          width: '100%',
          margin: '0 auto',
          boxSizing: 'border-box',
        }}
      >
        {/* ──── Left Panel: Interaction Form ──── */}
        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            height: 'calc(100vh - 168px)',
            overflow: 'hidden',
          }}
        >
          <div className="panel-header">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2">
              <path d="M9 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
              <polyline points="9 2 9 9 16 9"/>
              <line x1="8" y1="13" x2="16" y2="13"/>
              <line x1="8" y1="17" x2="13" y2="17"/>
            </svg>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: 14 }}>Interaction Details</p>
              <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>Structured form entry</p>
            </div>
            <div className="tab-bar">
              <button
                id="tab-form-btn"
                className={`tab-btn ${formTab === 'form' ? 'active' : ''}`}
                onClick={() => setFormTab('form')}
              >
                📝 Form
              </button>
              <button
                id="tab-history-btn"
                className={`tab-btn ${formTab === 'history' ? 'active' : ''}`}
                onClick={() => setFormTab('history')}
              >
                📚 History
              </button>
            </div>
          </div>

          <div style={{ flex: 1, overflowY: 'auto' }}>
            <InteractionForm activeTab={formTab} />
          </div>
        </div>

        {/* ──── Right Panel: AI Chat + Tools Demo ──── */}
        <div
          className="card"
          style={{
            display: 'flex',
            flexDirection: 'column',
            height: 'calc(100vh - 168px)',
            overflow: 'hidden',
          }}
        >
          <div className="panel-header">
            <div
              style={{
                width: 36, height: 36,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #2563eb, #7c3aed)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2">
                <path d="M12 2a10 10 0 0 1 10 10c0 5.52-4.48 10-10 10S2 17.52 2 12 6.48 2 12 2z"/>
                <path d="M12 8v4l3 3"/>
              </svg>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ margin: 0, fontWeight: 700, fontSize: 14 }}>PharmAI Assistant</p>
              <p style={{ margin: 0, fontSize: 11, color: '#94a3b8' }}>LangGraph agent · Groq LLM</p>
            </div>
            <div className="tab-bar">
              <button
                id="tab-chat-btn"
                className={`tab-btn ${activeTab === 'chat' ? 'active' : ''}`}
                onClick={() => setActiveTab('chat')}
              >
                💬 Chat
              </button>
              <button
                id="tab-tools-btn"
                className={`tab-btn ${activeTab === 'tools' ? 'active' : ''}`}
                onClick={() => setActiveTab('tools')}
              >
                🛠️ Tools
              </button>
            </div>
          </div>

          <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {activeTab === 'chat' ? (
              <ChatInterface />
            ) : (
              <div style={{ flex: 1, overflowY: 'auto' }}>
                <ToolsDemo />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;

import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

export default function MCPChatDemo() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [docs, setDocs] = useState([]);
  const [prompts, setPrompts] = useState([]);
  const [error, setError] = useState(null);
  const [selectedDocContent, setSelectedDocContent] = useState(null);

  const chatEndRef = useRef(null);

  useEffect(() => {
    loadMcpMetadata();
    loadHistory();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const loadMcpMetadata = async () => {
    try {
      const [docsRes, promptsRes] = await Promise.all([
        axios.get('/api/mcp/docs'),
        axios.get('/api/mcp/prompts')
      ]);
      setDocs(docsRes.data.docs || []);
      setPrompts(promptsRes.data.prompts || []);
    } catch (err) {
      console.error('Failed to load MCP metadata', err);
    }
  };

  const loadHistory = async () => {
    try {
      const res = await axios.get('/api/mcp/history');
      setMessages(res.data.history || []);
    } catch (err) {
      console.error('Failed to load history', err);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;

    const userMsg = query;
    setQuery('');
    setLoading(true);
    setError(null);

    // Optimistically add user message to list
    setMessages(prev => [...prev, { role: 'user', content: [{ type: 'text', text: userMsg }] }]);

    try {
      const res = await axios.post('/api/mcp/chat', { query: userMsg });
      setMessages(res.data.history || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await axios.post('/api/mcp/reset');
      setMessages([]);
    } catch (err) {
      setError('Failed to reset history');
    } finally {
      setLoading(false);
    }
  };

  const handleDocClick = async (docId) => {
    try {
      const res = await axios.get(`/api/mcp/docs/${encodeURIComponent(docId)}`);
      setSelectedDocContent({ docId, content: res.data.content });
    } catch (err) {
      setError(`Failed to read document ${docId}`);
    }
  };

  const handlePromptClick = (promptName) => {
    setQuery(`/${promptName} `);
  };

  return (
    <div className="container">
      <h1>🤖 MCP Agent Chat Room</h1>
      <p>
        An interactive agent connected to a Model Context Protocol (MCP) server. The agent can read specific files in the server database (referenced using <code>@docName</code>) and invoke slash command prompts.
      </p>

      <div className="grid-3" style={{ gridTemplateColumns: '1.2fr 3fr' }}>
        {/* Left column: Server context panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Docs list */}
          <div className="card" style={{ flex: 1, maxHeight: '250px', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>📄 MCP Documents</h3>
            {docs.length === 0 ? (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '1rem' }}>No docs available.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.5rem' }}>
                {docs.map(docId => (
                  <button
                    key={docId}
                    onClick={() => handleDocClick(docId)}
                    style={{
                      textAlign: 'left',
                      padding: '0.4rem 0.5rem',
                      background: 'rgba(255, 255, 255, 0.02)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      color: 'var(--accent-cyan)',
                      fontSize: '0.75rem',
                      fontFamily: 'var(--font-mono)',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    @{docId}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Prompts list */}
          <div className="card" style={{ flex: 1, maxHeight: '250px', overflowY: 'auto' }}>
            <h3 style={{ fontSize: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>⚡ Slash Commands</h3>
            {prompts.length === 0 ? (
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '1rem' }}>No commands.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.5rem' }}>
                {prompts.map(p => (
                  <button
                    key={p.name}
                    onClick={() => handlePromptClick(p.name)}
                    style={{
                      textAlign: 'left',
                      padding: '0.4rem',
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid var(--border-color)',
                      borderRadius: '6px',
                      color: 'var(--accent-pink)',
                      fontSize: '0.75rem',
                      cursor: 'pointer'
                    }}
                  >
                    <strong>/{p.name}</strong>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '0.15rem' }}>{p.description}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Main chat area */}
        <div className="chat-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.2)', padding: '0.75rem 1.25rem', borderBottom: '1px solid var(--border-color)', flexShrink: 0 }}>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <span style={{ width: '8px', height: '8px', background: 'var(--success)', borderRadius: '50%', display: 'inline-block' }} />
              <strong style={{ fontSize: '0.9rem' }}>MCP Agent Session</strong>
            </div>
            <button onClick={handleReset} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }} disabled={loading}>
              Clear Chat
            </button>
          </div>

          {/* Messages block */}
          <div className="chat-messages" style={{ flex: 1 }}>
            {messages.length === 0 ? (
              <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center', padding: '2rem' }}>
                Mention document databases using @docName (e.g. "@deposition.md") or click custom slash commands on the sidebar.
              </div>
            ) : (
              messages.map((m, idx) => {
                const isUser = m.role === 'user';
                const textParts = (m.content || [])
                  .filter(c => c.type === 'text')
                  .map(c => c.text)
                  .join('\n');
                const toolCalls = (m.content || []).filter(c => c.type === 'tool_use');

                if (!textParts && toolCalls.length === 0) return null;

                return (
                  <div key={idx} className={`message-bubble ${isUser ? 'message-user' : 'message-assistant'}`}>
                    {textParts && <div style={{ whiteSpace: 'pre-wrap' }}>{textParts}</div>}
                    {toolCalls.length > 0 && (
                      <div style={{ marginTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '0.5rem', fontSize: '0.8rem' }}>
                        {toolCalls.map(tc => (
                          <div key={tc.id} style={{ color: 'var(--accent-cyan)' }}>
                            🛠️ Called MCP tool: <strong>{tc.name}</strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {loading && (
              <div className="message-bubble message-assistant" style={{ fontStyle: 'italic', color: 'var(--text-secondary)', display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <div style={{
                  width: '8px',
                  height: '8px',
                  background: 'var(--text-secondary)',
                  borderRadius: '50%',
                  animation: 'bounce 0.6s infinite alternate'
                }} />
                Agent is reviewing MCP resources and preparing response...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Form console */}
          <form onSubmit={handleSendMessage} className="chat-input-area">
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Query the agent, reference @deposition.md, or run /format deposition.md..."
              disabled={loading}
              style={{ flex: 1 }}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !query.trim()}>
              Send
            </button>
          </form>
        </div>
      </div>

      {/* Popups for selected document read */}
      {selectedDocContent && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 100,
          padding: '2rem'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '700px', height: '80%', display: 'flex', flexDirection: 'column', margin: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <h3>📄 Document Content: {selectedDocContent.docId}</h3>
              <button onClick={() => setSelectedDocContent(null)} className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem' }}>✕ Close</button>
            </div>
            <pre style={{
              flex: 1,
              background: '#04040a',
              color: '#34d399',
              padding: '1.25rem',
              overflowY: 'auto',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap',
              fontFamily: 'var(--font-mono)'
            }}>
              {selectedDocContent.content}
            </pre>
          </div>
        </div>
      )}

      {error && (
        <div className="card" style={{ marginTop: '1rem', borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
          <p style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>
        </div>
      )}
      <style>{`
        @keyframes bounce {
          from { transform: translateY(0); }
          to { transform: translateY(-4px); }
        }
      `}</style>
    </div>
  );
}

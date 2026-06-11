import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function ToolsDemo() {
  const [query, setQuery] = useState('What is the current datetime and what will it be in 3 hours and 30 minutes? Also, set a reminder to call Mom at that new time.');
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState([]);
  const [schemas, setSchemas] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Load available tool schemas
    axios.get('/api/tools/schemas')
      .then(res => setSchemas(res.data.tools || []))
      .catch(err => console.error('Failed to load schemas', err));
  }, []);

  const handleRun = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSteps([]);
    setError(null);

    try {
      const res = await axios.post('/api/tools/chat', { query, tools: 'all' });
      setSteps(res.data.steps || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🔧 Agentic Tools Loop</h1>
      <p>
        This demo showcases Claude running in a multi-step agentic loop. Claude chooses which tools to call, inspects their output, and acts autonomously until it achieves its goal.
      </p>

      <div className="grid-2">
        <div>
          <div className="card">
            <h3>System Tools Available</h3>
            <p style={{ fontSize: '0.9rem' }}>The model has access to the following function schemas:</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
              {schemas.map(s => (
                <div key={s.name} style={{ background: 'rgba(255,255,255,0.03)', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <code style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{s.name}</code>
                    <span className="badge badge-indigo">Schema</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{s.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <form onSubmit={handleRun} className="card">
            <label htmlFor="queryInput">Agent Goal / Question</label>
            <textarea
              id="queryInput"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Ask the agent to perform datetime operations or set reminders..."
              style={{ minHeight: '120px', marginBottom: '1rem' }}
            />
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Running Agent Loop...' : 'Execute Agent Loop 🚀'}
            </button>
          </form>

          {error && (
            <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
              <h3 style={{ color: 'var(--danger)' }}>Error</h3>
              <p>{error}</p>
            </div>
          )}

          {steps.length > 0 && (
            <div className="card">
              <h3>Agent Execution Steps</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
                {steps.map((step, idx) => (
                  <div key={idx}>
                    {step.type === 'text' && (
                      <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                        <span className="badge badge-indigo" style={{ marginBottom: '0.5rem' }}>Thought / Response</span>
                        <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{step.content}</div>
                      </div>
                    )}
                    {step.type === 'tool_call' && (
                      <div className="tool-step">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 600 }}>
                          <span>🛠️ Called Tool: <code style={{ color: 'var(--accent-pink)' }}>{step.name}</code></span>
                          <span className="badge badge-teal">Execution</span>
                        </div>
                        <pre className="code-block">{JSON.stringify(step.input, null, 2)}</pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

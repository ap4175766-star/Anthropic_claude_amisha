import React, { useState } from 'react';
import axios from 'axios';

export default function ThinkingDemo() {
  const [query, setQuery] = useState('How many r\'s are in the word strawberry? Detail your logical reasoning step-by-step to be absolutely sure.');
  const [thinkingBudget, setThinkingBudget] = useState(1024);
  const [loading, setLoading] = useState(false);
  const [thinking, setThinking] = useState([]);
  const [redacted, setRedacted] = useState([]);
  const [response, setResponse] = useState('');
  const [usage, setUsage] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setThinking([]);
    setRedacted([]);
    setResponse('');
    setUsage(null);
    setError(null);

    try {
      const res = await axios.post('/api/thinking/chat', {
        query,
        thinkingBudget: parseInt(thinkingBudget, 10),
      });
      setThinking(res.data.thinking || []);
      setRedacted(res.data.redacted || []);
      setResponse(res.data.response || '');
      setUsage(res.data.usage || null);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🧠 Extended Reasoning (Thinking)</h1>
      <p>
        Claude 3.7 Sonnet supports an extended thinking budget. The model reasons through complex problems inside a designated private reasoning block before delivering the final answer.
      </p>

      <form onSubmit={handleSubmit} className="card">
        <div className="grid-2">
          <div>
            <label htmlFor="thinkingQueryInput">Complex Prompt</label>
            <textarea
              id="thinkingQueryInput"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Provide a logic puzzle, math problem, or tricky prompt..."
              style={{ minHeight: '100px' }}
            />
          </div>
          <div>
            <label htmlFor="budgetSlider">Thinking Budget: {thinkingBudget} tokens</label>
            <input
              id="budgetSlider"
              type="range"
              min="1024"
              max="8192"
              step="512"
              value={thinkingBudget}
              onChange={e => setThinkingBudget(e.target.value)}
              style={{ width: '100%', marginTop: '1rem', accentColor: 'var(--primary)' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
              <span>1024 (Minimum)</span>
              <span>8192 (Maximum)</span>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', marginTop: '1rem' }}>
              {loading ? 'Thinking...' : 'Run with Reasoning 🧠'}
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
          <h3 style={{ color: 'var(--danger)' }}>Error</h3>
          <p>{error}</p>
        </div>
      )}

      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '3rem' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '3px solid rgba(99, 102, 241, 0.1)',
            borderTop: '3px solid var(--primary)',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            marginBottom: '1rem'
          }} />
          <p style={{ color: 'var(--text-secondary)' }}>Claude is thinking. This may take a minute depending on the budget...</p>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      )}

      {(thinking.length > 0 || redacted.length > 0 || response) && (
        <div className="grid-2">
          {/* Thinking Block Panel */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 'fit-content' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ color: 'var(--accent-cyan)' }}>🧠 Internal Chain of Thought</h3>
              <span className="badge badge-teal">Reasoning Block</span>
            </div>
            <div style={{
              background: '#04040a',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.85rem',
              maxHeight: '400px',
              overflowY: 'auto',
              color: '#93c5fd',
              whiteSpace: 'pre-wrap',
              lineHeight: 1.6
            }}>
              {thinking.length > 0 ? thinking.join('\n') : redacted.join('\n')}
            </div>
          </div>

          {/* Final Output Panel */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 'fit-content' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>✨ Final Answer</h3>
              <span className="badge badge-indigo">Output</span>
            </div>
            <div style={{
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
              minHeight: '200px',
              whiteSpace: 'pre-wrap',
              lineHeight: 1.6
            }}>
              {response}
            </div>

            {usage && (
              <div style={{
                marginTop: '1.5rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border-color)',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.8rem',
                color: 'var(--text-secondary)'
              }}>
                <span>Input: <strong>{usage.input_tokens}</strong> tokens</span>
                <span>Thinking: <strong>{usage.reasoning_tokens || 0}</strong> tokens</span>
                <span>Output: <strong>{usage.output_tokens}</strong> tokens</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

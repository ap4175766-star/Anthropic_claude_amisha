import React, { useState } from 'react';
import axios from 'axios';

export default function WebSearchDemo() {
  const [query, setQuery] = useState('What were the major achievements or events in space exploration in the last week?');
  const [maxUses, setMaxUses] = useState(3);
  const [allowedDomains, setAllowedDomains] = useState('nasa.gov, space.com');
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [usage, setUsage] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setResponse('');
    setSearchResults([]);
    setUsage(null);
    setError(null);

    // Convert comma list to array
    const domains = allowedDomains
      .split(',')
      .map(d => d.trim())
      .filter(d => d.length > 0);

    try {
      const res = await axios.post('/api/web-search/query', {
        query,
        maxUses: parseInt(maxUses, 10),
        allowedDomains: domains
      });
      setResponse(res.data.response || '');
      setSearchResults(res.data.searchResults || []);
      setUsage(res.data.usage || null);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🔍 Claude Web Search Integration</h1>
      <p>
        Equip Claude with Google/Web Search capabilities using the <code>web_search_20250305</code> tool. Set strict domain filters and maximum search use counts below.
      </p>

      <div className="grid-2">
        <div>
          <form onSubmit={handleSubmit} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <label htmlFor="searchQueryInput">Search Query</label>
              <textarea
                id="searchQueryInput"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Ask something that requires real-time web results..."
                style={{ minHeight: '80px' }}
              />
            </div>

            <div className="grid-2" style={{ gap: '1rem' }}>
              <div>
                <label htmlFor="maxUsesInput">Max Searches</label>
                <input
                  id="maxUsesInput"
                  type="number"
                  min="1"
                  max="10"
                  value={maxUses}
                  onChange={e => setMaxUses(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="allowedDomainsInput">Allowed Domains</label>
                <input
                  id="allowedDomainsInput"
                  type="text"
                  value={allowedDomains}
                  onChange={e => setAllowedDomains(e.target.value)}
                  placeholder="e.g. nasa.gov, space.com"
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Searching Web...' : 'Search & Answer 🔍'}
            </button>
          </form>

          {error && (
            <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
              <h3 style={{ color: 'var(--danger)' }}>Error</h3>
              <p>{error}</p>
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="card">
              <h3>🌐 Raw Search Hits</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem', maxHeight: '250px', overflowY: 'auto' }}>
                {searchResults.map((result, idx) => (
                  <div key={idx} style={{
                    padding: '0.75rem',
                    background: 'rgba(0,0,0,0.2)',
                    borderRadius: 'var(--radius-md)',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.85rem',
                    lineHeight: 1.4
                  }}>
                    <div style={{ fontWeight: 600, color: 'var(--accent-cyan)', marginBottom: '0.25rem' }}>Result #{idx + 1}</div>
                    <div style={{ color: 'var(--text-secondary)' }}>{typeof result === 'string' ? result : JSON.stringify(result)}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="card" style={{ minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>📝 Claude Compiled Answer</h3>
              <span className="badge badge-indigo">Synthesized Response</span>
            </div>

            {loading ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{
                  width: '30px',
                  height: '30px',
                  border: '3px solid rgba(99, 102, 241, 0.1)',
                  borderTop: '3px solid var(--primary)',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite',
                  marginBottom: '1rem'
                }} />
                <p style={{ color: 'var(--text-secondary)' }}>Consulting search indexes, filtering domains, drafting summary...</p>
              </div>
            ) : response ? (
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, fontSize: '0.95rem' }}>
                  {response}
                </div>
                {usage && (
                  <div style={{
                    marginTop: '1.5rem',
                    paddingTop: '1rem',
                    borderTop: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.75rem',
                    color: 'var(--text-secondary)'
                  }}>
                    <span>Input: <strong>{usage.input_tokens}</strong> tokens</span>
                    <span>Output: <strong>{usage.output_tokens}</strong> tokens</span>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Type a query and launch search to view real-time results.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

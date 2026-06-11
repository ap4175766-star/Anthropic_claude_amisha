import React, { useState } from 'react';
import axios from 'axios';
import "./CachingDemo.css";
export default function CachingDemo() {
  const [query, setQuery] = useState('Create a React.js Express route to handle file uploads using multer and explain it.');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);

  const handleRun = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError(null);
    const startTime = Date.now();

    try {
      const res = await axios.post('/api/caching/chat', { query });
      const durationMs = Date.now() - startTime;

      setHistory(prev => [
        {
          query,
          response: res.data.response || '',
          usage: res.data.usage || {},
          duration: durationMs,
          timestamp: new Date().toLocaleTimeString(),
        },
        ...prev,
      ]);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

 return (
  <div className="cache-page">
    <div className="cache-header">
      <h1>Prompt Caching Dashboard</h1>
      <p>
        By attaching the
        <code> cache_control: {"{ type: 'ephemeral' }"} </code>
        block in the system prompt or tool array, subsequent requests read the
        prompt directly from cache, saving cost and reducing latency.
      </p>
    </div>

    <div className="cache-grid">

      {/* Left Side */}
      <div>
        <form onSubmit={handleRun} className="cache-card">
          <label htmlFor="cachingQueryInput">
            Prompt (System & Tools Cached)
          </label>

          <textarea
            id="cachingQueryInput"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask Claude to generate some JS/TS code..."
            className="cache-textarea"
          />

          <button
            type="submit"
            className="cache-btn"
            disabled={loading}
          >
            {loading ? "Running Cached Chat..." : "Send Message ⚡"}
          </button>
        </form>

        {error && (
          <div className="cache-error-card">
            <h3>Error</h3>
            <p>{error}</p>
          </div>
        )}

        <div className="cache-card">
          <h3>How to Test Cache Savings</h3>

          <ol className="cache-list">
            <li>
              Send a first query. Cache Creation tokens will be high.
            </li>
            <li>
              Send a second query immediately after.
            </li>
            <li>
              Cache Read tokens increase and response becomes faster.
            </li>
          </ol>
        </div>
      </div>

      {/* Right Side */}
      <div>
        <div className="cache-card cache-history-card">
          <h3>📊 Call Performance History</h3>

          {history.length === 0 ? (
            <div className="cache-empty">
              No API calls made yet.
            </div>
          ) : (
            <div className="cache-history-list">
              {history.map((item, idx) => {
                const hasCacheHit =
                  item.usage.cache_read_input_tokens > 0;

                return (
                  <div
                    key={idx}
                    className={`history-item ${
                      hasCacheHit ? "cache-hit" : "cache-write"
                    }`}
                  >
                    <div className="history-header">
                      <strong>
                        "{item.query.substring(0, 45)}..."
                      </strong>

                      <span
                        className={`history-badge ${
                          hasCacheHit
                            ? "badge-success"
                            : "badge-primary"
                        }`}
                      >
                        {hasCacheHit
                          ? "⚡ CACHE HIT"
                          : "🔄 CACHE WRITE"}
                      </span>
                    </div>

                    <div className="metrics-grid">
                      <div>
                        Time
                        <strong>{item.duration}ms</strong>
                      </div>

                      <div>
                        Cache Write
                        <strong>
                          {item.usage.cache_creation_input_tokens || 0}
                        </strong>
                      </div>

                      <div>
                        Cache Read
                        <strong>
                          {item.usage.cache_read_input_tokens || 0}
                        </strong>
                      </div>
                    </div>

                    <div className="response-box">
                      {item.response}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

    </div>
  </div>
);
}

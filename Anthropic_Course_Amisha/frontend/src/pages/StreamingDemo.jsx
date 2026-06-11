import React, { useState, useRef, useEffect } from 'react';

export default function StreamingDemo() {
  const [query, setQuery] = useState('Create a fake computer science article with an abstract and review, and save it using save_article.');
  const [loading, setLoading] = useState(false);
  const [streamData, setStreamData] = useState([]);
  const [activeTool, setActiveTool] = useState(null);
  const [error, setError] = useState(null);
  const eventSourceRef = useRef(null);
  const outputEndRef = useRef(null);

  // Auto-scroll to bottom of stream log
  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [streamData, activeTool]);

  const handleStartStream = (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    if (eventSourceRef.current) {
      eventSourceRef.current.close();
    }

    setLoading(true);
    setStreamData([]);
    setActiveTool(null);
    setError(null);

    const url = `/api/streaming/chat?query=${encodeURIComponent(query)}`;
    const eventSource = new EventSource(url);
    eventSourceRef.current = eventSource;

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'text') {
          setStreamData(prev => {
            const last = prev[prev.length - 1];
            if (last && last.type === 'text') {
              return [...prev.slice(0, -1), { ...last, content: last.content + data.text }];
            }
            return [...prev, { type: 'text', content: data.text }];
          });
        } else if (data.type === 'tool_start') {
          setActiveTool({ name: data.name, json: '' });
          setStreamData(prev => [...prev, { type: 'system', content: `🛠️ Tool execution started: ${data.name}` }]);
        } else if (data.type === 'tool_json') {
          setActiveTool(prev => prev ? { ...prev, json: prev.json + (data.partial || '') } : null);
        } else if (data.type === 'tool_end') {
          setActiveTool(null);
          setStreamData(prev => [...prev, { type: 'system', content: `✅ Tool execution completed: ${data.name}` }]);
        } else if (data.type === 'tool_result') {
          setStreamData(prev => [...prev, { type: 'result', name: data.name, content: data.result }]);
        } else if (data.type === 'done') {
          setLoading(false);
          eventSource.close();
        } else if (data.type === 'error') {
          setError(data.message);
          setLoading(false);
          eventSource.close();
        }
      } catch (err) {
        console.error('Failed to parse SSE event', err);
      }
    };

    eventSource.onerror = (err) => {
      setError('Connection interrupted or lost.');
      setLoading(false);
      eventSource.close();
    };
  };

  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
    };
  }, []);

  return (
    <div className="container">
      <h1>📡 Real-Time Token Streaming</h1>
      <p>
        Watch Claude output text in real-time and construct tool arguments incrementally. The SSE stream captures partial JSON arguments before launching local function execution.
      </p>

      <div className="grid-2">
        <div>
          <form onSubmit={handleStartStream} className="card">
            <label htmlFor="streamQueryInput">Stream Query</label>
            <textarea
              id="streamQueryInput"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Ask Claude to stream a response or call the save_article tool..."
              style={{ minHeight: '120px', marginBottom: '1rem' }}
            />
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Streaming Responses...' : 'Start Streaming SSE 📡'}
            </button>
          </form>

          {error && (
            <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
              <h3 style={{ color: 'var(--danger)' }}>Connection Error</h3>
              <p>{error}</p>
            </div>
          )}

          {activeTool && (
            <div className="card" style={{ borderLeft: '4px solid var(--accent-pink)', background: 'rgba(236, 72, 153, 0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <strong style={{ color: 'var(--accent-pink)' }}>⚡ ACCUMULATING TOOL ARGUMENTS: {activeTool.name}</strong>
                <span className="badge badge-pink" style={{ animation: 'pulse 1s infinite alternate' }}>Receiving JSON</span>
              </div>
              <pre className="code-block" style={{ maxHeight: '180px', overflowY: 'auto' }}>
                {activeTool.json || '// Constructing JSON structure...'}
              </pre>
            </div>
          )}
          <style>{`
            @keyframes pulse {
              from { opacity: 0.6; }
              to { opacity: 1; }
            }
          `}</style>
        </div>

        <div>
          <div className="card" style={{ height: '500px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexShrink: 0 }}>
              <h3>📟 SSE Stream Output Console</h3>
              <span className="badge badge-indigo">{loading ? 'Connected' : 'Offline'}</span>
            </div>
            
            <div style={{
              flex: 1,
              background: '#04040a',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius-md)',
              padding: '1.25rem',
              overflowY: 'auto',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.85rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              lineHeight: 1.6
            }}>
              {streamData.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '4rem' }}>
                  Click Start Streaming to open the EventSource connection and print incoming events.
                </div>
              ) : (
                streamData.map((item, idx) => {
                  if (item.type === 'text') {
                    return (
                      <div key={idx} style={{ color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                        {item.content}
                        {loading && idx === streamData.length - 1 && (
                          <span style={{
                            display: 'inline-block',
                            width: '6px',
                            height: '14px',
                            background: 'var(--primary)',
                            marginLeft: '2px',
                            animation: 'blink 0.8s infinite'
                          }} />
                        )}
                      </div>
                    );
                  }
                  if (item.type === 'system') {
                    return (
                      <div key={idx} style={{ color: 'var(--text-muted)', fontStyle: 'italic', borderLeft: '2px solid var(--border-color)', paddingLeft: '0.5rem' }}>
                        {item.content}
                      </div>
                    );
                  }
                  if (item.type === 'result') {
                    return (
                      <div key={idx} style={{ color: 'var(--success)', padding: '0.5rem', background: 'rgba(16, 185, 129, 0.05)', borderRadius: '6px', border: '1px solid rgba(16, 185, 129, 0.1)' }}>
                        <strong>↳ Tool Result:</strong> {JSON.stringify(item.content)}
                      </div>
                    );
                  }
                  return null;
                })
              )}
              <div ref={outputEndRef} />
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @keyframes blink {
          0%, 100% { opacity: 0; }
          50% { opacity: 1; }
        }
      `}</style>
    </div>
  );
}

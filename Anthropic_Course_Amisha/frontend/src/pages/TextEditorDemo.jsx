import React, { useState, useEffect } from 'react';
import axios from 'axios';

export default function TextEditorDemo() {
  const [query, setQuery] = useState('Create a hello.js file with a simple greet function. Then, edit it to add a comment block explaining it.');
  const [loading, setLoading] = useState(false);
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileContent, setFileContent] = useState('');
  const [steps, setSteps] = useState([]);
  const [error, setError] = useState(null);

  const sessionId = 'editor-session-default';

  useEffect(() => {
    fetchFiles();
  }, []);

  const fetchFiles = async () => {
    try {
      const res = await axios.get(`/api/text-editor/files/${sessionId}`);
      setFiles(res.data.files || []);
    } catch (err) {
      console.error('Failed to load file list', err);
    }
  };

  const loadFileContent = async (filePath) => {
    setSelectedFile(filePath);
    setFileContent('Loading...');
    try {
      const res = await axios.get(`/api/text-editor/file`, {
        params: { sessionId, path: filePath }
      });
      setFileContent(res.data.content || '');
    } catch (err) {
      setFileContent(`Error loading file: ${err.message}`);
    }
  };

  const handleRun = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setSteps([]);
    setError(null);

    try {
      const res = await axios.post('/api/text-editor/run', { query, sessionId });
      setSteps(res.data.steps || []);
      const updatedFiles = res.data.files || [];
      setFiles(updatedFiles);

      // Auto-open first updated file if no file was open
      if (updatedFiles.length > 0) {
        loadFileContent(updatedFiles[updatedFiles.length - 1]);
      }
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>✏️ Virtual Workspace File Editor</h1>
      <p>
        Claude can perform virtual disk editing. Using the <code>text_editor</code> tool, Claude lists directory structures, creates files, edits target lines using replacement ranges, and undoes mistakes.
      </p>

      <div className="grid-3" style={{ gridTemplateColumns: '1fr 2fr 1.5fr' }}>
        {/* File Tree Explorer */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '520px' }}>
          <h3>📁 Workspace Files</h3>
          {files.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No files created. Run the agent below.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '1rem', overflowY: 'auto' }}>
              {files.map(filePath => (
                <button
                  key={filePath}
                  onClick={() => loadFileContent(filePath)}
                  style={{
                    textAlign: 'left',
                    padding: '0.5rem 0.75rem',
                    background: selectedFile === filePath ? 'var(--primary)' : 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    color: '#fff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  📄 {filePath}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Editor Screen */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '520px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <h3 style={{ margin: 0 }}>✏️ Editor View</h3>
            {selectedFile && <span className="badge badge-teal" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>{selectedFile}</span>}
          </div>
          {selectedFile ? (
            <pre className="code-block" style={{
              flex: 1,
              margin: '0.5rem 0 0 0',
              background: '#04040a',
              color: '#34d399',
              padding: '1.25rem',
              overflowY: 'auto',
              borderRadius: 'var(--radius-md)',
              fontSize: '0.85rem',
              lineHeight: 1.5,
              whiteSpace: 'pre-wrap'
            }}>
              {fileContent}
            </pre>
          ) : (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              Select a file from the explorer or query the agent to create one.
            </div>
          )}
        </div>

        {/* Command & Log Console */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '520px' }}>
          <form onSubmit={handleRun} className="card" style={{ flexShrink: 0, margin: 0 }}>
            <h3>💬 Instruction Console</h3>
            <textarea
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="e.g. Create app.py with python flask template..."
              style={{ minHeight: '80px', margin: '0.75rem 0' }}
            />
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Running Loop...' : 'Send Edit Instruction 🚀'}
            </button>
          </form>

          {error && (
            <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)', margin: 0 }}>
              <p style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>
            </div>
          )}

          <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', margin: 0, minHeight: 0 }}>
            <h3 style={{ marginBottom: '0.5rem' }}>📟 Agent Log</h3>
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', paddingRight: '0.25rem' }}>
              {steps.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', marginTop: '2rem' }}>
                  Agent tool execution traces print here.
                </div>
              ) : (
                steps.map((step, idx) => (
                  <div key={idx} style={{
                    padding: '0.5rem',
                    background: 'rgba(255, 255, 255, 0.02)',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    fontSize: '0.75rem'
                  }}>
                    {step.type === 'text' && (
                      <div style={{ color: 'var(--text-secondary)' }}>{step.content}</div>
                    )}
                    {step.type === 'tool_call' && (
                      <div style={{ color: 'var(--accent-pink)', fontFamily: 'var(--font-mono)' }}>
                        🛠️ Command: <strong>{step.command}</strong>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Path: {step.path}</div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

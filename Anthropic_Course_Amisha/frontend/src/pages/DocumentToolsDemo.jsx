import React, { useState } from 'react';
import axios from 'axios';

export default function DocumentToolsDemo() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [markdown, setMarkdown] = useState('');
  const [metadata, setMetadata] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      const ext = selectedFile.name.split('.').pop().toLowerCase();
      if (!['pdf', 'docx'].includes(ext)) {
        setError('Only PDF and DOCX files are supported.');
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setError(null);
      setMarkdown('');
      setMetadata(null);
    }
  };

  const handleConvert = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setMarkdown('');
    setMetadata(null);
    setError(null);
    setCopied(false);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post('/api/documents/convert', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setMarkdown(res.data.markdown || '');
      setMetadata({
        filename: res.data.filename,
        fileType: res.data.fileType,
        charCount: res.data.charCount
      });
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    if (!markdown) return;
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="container">
      <h1>📄 Document Converter Pipeline</h1>
      <p>
        Convert binary files (PDFs, Microsoft Word DOCX) into clean, structured Markdown content. The converter reads raw layout buffers and writes Markdown tables, headers, and text blocks.
      </p>

      <div className="grid-2">
        {/* Upload Pane */}
        <div>
          <form onSubmit={handleConvert} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <h3>1. Select Document File</h3>
            <div style={{
              padding: '2.5rem 1.5rem',
              border: '2px dashed var(--border-color)',
              borderRadius: 'var(--radius-lg)',
              background: 'rgba(255, 255, 255, 0.01)',
              textAlign: 'center',
              cursor: 'pointer',
              position: 'relative'
            }}>
              <input
                id="docFileInput"
                type="file"
                accept=".pdf,.docx"
                onChange={handleFileChange}
                style={{
                  position: 'absolute',
                  top: 0, left: 0, width: '100%', height: '100%',
                  opacity: 0, cursor: 'pointer'
                }}
              />
              <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📁</div>
              <strong style={{ fontSize: '1rem', color: 'var(--text-primary)' }}>
                {file ? file.name : 'Drag & drop or browse files'}
              </strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
                Supports PDF or DOCX format (up to 50MB)
              </div>
            </div>

            {file && (
              <div style={{
                background: 'rgba(99, 102, 241, 0.05)',
                border: '1px solid var(--border-color)',
                padding: '0.75rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.85rem'
              }}>
                📄 <strong>Selected:</strong> {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={loading || !file} style={{ width: '100%' }}>
              {loading ? 'Converting Layout...' : 'Convert to Markdown 🚀'}
            </button>
          </form>

          {error && (
            <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
              <h3 style={{ color: 'var(--danger)' }}>Conversion Error</h3>
              <p>{error}</p>
            </div>
          )}

          {metadata && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <h3>📈 Document Details</h3>
              <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                <div>Name: <strong>{metadata.filename}</strong></div>
                <div>Format: <strong style={{ textTransform: 'uppercase' }}>{metadata.fileType}</strong></div>
                <div>Length: <strong>{metadata.charCount}</strong> characters</div>
              </div>
            </div>
          )}
        </div>

        {/* Output Pane */}
        <div>
          <div className="card" style={{ height: '450px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexShrink: 0 }}>
              <h3>📝 Rendered Markdown</h3>
              {markdown && (
                <button onClick={copyToClipboard} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.8rem' }}>
                  {copied ? '✓ Copied!' : '📋 Copy'}
                </button>
              )}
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
                <p style={{ color: 'var(--text-secondary)' }}>Running document parser, scanning tables and structures...</p>
              </div>
            ) : markdown ? (
              <pre className="code-block" style={{
                flex: 1,
                margin: 0,
                background: '#04040a',
                color: '#e2e8f0',
                padding: '1.25rem',
                overflowY: 'auto',
                fontSize: '0.85rem',
                lineHeight: 1.5,
                whiteSpace: 'pre-wrap'
              }}>
                {markdown}
              </pre>
            ) : (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Upload a document file to convert it to clean Markdown structures.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

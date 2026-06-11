import React, { useState } from 'react';
import axios from 'axios';

export default function ImagesDemo() {
  const [activeTab, setActiveTab] = useState('upload');
  const [file, setFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [imageUrl, setImageUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState('');
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setFile(selectedFile);
      setImagePreview(URL.createObjectURL(selectedFile));
    }
  };

  const handleRunUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setAnalysis('');
    setError(null);

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await axios.post('/api/images/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAnalysis(res.data.analysis || '');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRunUrl = async (e) => {
    e.preventDefault();
    if (!imageUrl.trim()) return;

    setLoading(true);
    setAnalysis('');
    setError(null);

    try {
      const res = await axios.post('/api/images/analyze-url', { imageUrl });
      setAnalysis(res.data.analysis || '');
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>🖼️ Claude Vision Analysis</h1>
      <p>
        Analyze images with Claude. This demo executes a wildfire risk assessment on satellite imagery of residential properties, looking for canopy cover, chimneys, and vegetation clearing.
      </p>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
        <button
          onClick={() => setActiveTab('upload')}
          className="btn"
          style={{
            background: activeTab === 'upload' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
            color: '#fff',
            border: activeTab === 'upload' ? 'none' : '1px solid var(--border-color)'
          }}
        >
          📁 Upload Image File
        </button>
        <button
          onClick={() => setActiveTab('url')}
          className="btn"
          style={{
            background: activeTab === 'url' ? 'var(--primary)' : 'rgba(255,255,255,0.05)',
            color: '#fff',
            border: activeTab === 'url' ? 'none' : '1px solid var(--border-color)'
          }}
        >
          🔗 Image URL
        </button>
      </div>

      <div className="grid-2">
        <div>
          {activeTab === 'upload' ? (
            <form onSubmit={handleRunUpload} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <label htmlFor="satelliteUpload">Select Satellite / House Image</label>
              <input
                id="satelliteUpload"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                style={{
                  padding: '1.5rem',
                  border: '2px dashed var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  background: 'rgba(255, 255, 255, 0.02)',
                  cursor: 'pointer'
                }}
              />
              {imagePreview && (
                <div style={{ position: 'relative', width: '100%', height: '220px', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                  <img
                    src={imagePreview}
                    alt="Preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              )}
              <button type="submit" className="btn btn-primary" disabled={loading || !file} style={{ width: '100%' }}>
                {loading ? 'Analyzing Image...' : 'Analyze Wildfire Risk 🧯'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRunUrl} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <label htmlFor="satelliteUrlInput">Satellite Image URL</label>
              <input
                id="satelliteUrlInput"
                type="text"
                value={imageUrl}
                onChange={e => setImageUrl(e.target.value)}
                placeholder="Enter a public URL for a satellite or property image..."
              />
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                Sample: <code style={{ color: 'var(--accent-cyan)' }}>https://images.unsplash.com/photo-1524661135-423995f22d0b</code> (House in forest)
              </div>
              {imageUrl && (
                <div style={{ position: 'relative', width: '100%', height: '220px', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                  <img
                    src={imageUrl}
                    alt="URL Preview"
                    onError={(e) => { e.target.style.display = 'none'; }}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
              )}
              <button type="submit" className="btn btn-primary" disabled={loading || !imageUrl} style={{ width: '100%' }}>
                {loading ? 'Analyzing Image...' : 'Analyze Wildfire Risk 🧯'}
              </button>
            </form>
          )}

          {error && (
            <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
              <h3 style={{ color: 'var(--danger)' }}>Error</h3>
              <p>{error}</p>
            </div>
          )}
        </div>

        <div>
          <div className="card" style={{ minHeight: '380px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>🔍 Risk Assessment Results</h3>
              <span className="badge badge-indigo">Claude Report</span>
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
                <p style={{ color: 'var(--text-secondary)' }}>Scanning imagery, checking overhang density and chimney proximity...</p>
              </div>
            ) : analysis ? (
              <div style={{ whiteSpace: 'pre-wrap', lineHeight: 1.6, color: 'var(--text-primary)', fontSize: '0.95rem' }}>
                {analysis}
              </div>
            ) : (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Upload or link an image and click Analyze to view Claude's risk scorecard.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

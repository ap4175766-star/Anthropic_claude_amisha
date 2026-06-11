import React, { useState } from 'react';
import axios from 'axios';

const RAG_SAMPLE_DOC = `## THE ROLE OF LLM EMBEDDINGS
An embedding is a vector representation of a chunk of text that captures semantic meaning. Distance metrics like cosine similarity determine how close two text snippets are in conceptual space. In RAG pipelines, we compute query embeddings and retrieve chunks that match the query vector.

## THE MECHANICS OF BM25 SEARCH
BM25 is a keyword-based retrieval algorithm. It scores document segments by evaluating word frequencies, accounting for document lengths. Unlike vector search, BM25 excels at finding exact terms, product codes, or specific names within massive text datasets.

## RECIPROCAL RANK FUSION (RRF)
RRF combines keyword and vector search lists. It ranks document chunks based on their positioning in both vector and keyword search lists, rather than trying to normalize and sum disparate similarity scores directly. RRF produces highly accurate, multi-angle search results.`;

export default function RagDemo() {
  const [docText, setDocText] = useState(RAG_SAMPLE_DOC);
  const [query, setQuery] = useState('How do vector embeddings capture semantic meaning and how is that used in RAG?');
  const [indexing, setIndexing] = useState(false);
  const [indexed, setIndexed] = useState(false);
  const [searching, setSearching] = useState(false);
  
  const [vectorResults, setVectorResults] = useState([]);
  const [bm25Results, setBm25Results] = useState([]);
  const [hybridResults, setHybridResults] = useState([]);
  
  const [error, setError] = useState(null);
  const sessionId = 'rag-session-default';

  const handleIndex = async (e) => {
    e.preventDefault();
    if (!docText.trim()) return;

    setIndexing(true);
    setIndexed(false);
    setError(null);

    try {
      // Index in parallel across Vector, BM25, and Hybrid RRF stores
      await Promise.all([
        axios.post('/api/rag/vectordb/index', { text: docText, sessionId }),
        axios.post('/api/rag/bm25/index', { text: docText, sessionId }),
        axios.post('/api/rag/hybrid/index', { text: docText, sessionId })
      ]);
      setIndexed(true);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setIndexing(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    setSearching(true);
    setError(null);

    try {
      const [vecRes, bmRes, hybRes] = await Promise.all([
        axios.post('/api/rag/vectordb/search', { query, k: 2, sessionId }),
        axios.post('/api/rag/bm25/search', { query, k: 2, sessionId }),
        axios.post('/api/rag/hybrid/search', { query, k: 2, sessionId })
      ]);

      setVectorResults(vecRes.data.results || []);
      setBm25Results(bmRes.data.results || []);
      setHybridResults(hybRes.data.results || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="container">
      <h1>🔎 Unified RAG Retrieval Bench</h1>
      <p>
        Compare vector similarity search (dense), BM25 keyword search (sparse), and Reciprocal Rank Fusion (hybrid) side-by-side. Index document sections and test queries below.
      </p>

      <div className="grid-2">
        {/* Document Indexing Card */}
        <form onSubmit={handleIndex} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3>1. Document Indexer</h3>
          <textarea
            value={docText}
            onChange={e => setDocText(e.target.value)}
            placeholder="Paste text sections to index..."
            style={{ height: '200px' }}
          />
          <button type="submit" className="btn btn-secondary" disabled={indexing}>
            {indexing ? 'Indexing Documents...' : 'Index Document Sections 🗄️'}
          </button>
          {indexed && (
            <div style={{ color: 'var(--success)', fontSize: '0.9rem', fontWeight: 600, textAlign: 'center' }}>
              ✅ Sections indexed successfully in Vector, BM25, and Hybrid databases!
            </div>
          )}
        </form>

        {/* Search Query Card */}
        <form onSubmit={handleSearch} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <h3>2. Search Queries</h3>
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search query..."
          />
          <button type="submit" className="btn btn-primary" disabled={searching || !indexed}>
            {searching ? 'Querying Databases...' : 'Execute Parallel Searches 🔍'}
          </button>
          {!indexed && (
            <div style={{ color: 'var(--warning)', fontSize: '0.85rem', textAlign: 'center' }}>
              ⚠️ Index documents in step 1 first to activate search.
            </div>
          )}
        </form>
      </div>

      {error && (
        <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
          <p style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>
        </div>
      )}

      {/* Comparative Search Panel */}
      {(vectorResults.length > 0 || bm25Results.length > 0 || hybridResults.length > 0) && (
        <div className="grid-3" style={{ marginTop: '1.5rem' }}>
          {/* Dense Vector Search */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', color: 'var(--accent-cyan)' }}>🧬 Vector Search</h3>
              <span className="badge badge-indigo">Dense</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', maxHeight: '350px' }}>
              {vectorResults.map((r, idx) => (
                <div key={idx} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    <span>Rank #{idx + 1}</span>
                    <span>Dist: <strong>{r.distance?.toFixed(4)}</strong></span>
                  </div>
                  <div style={{ fontSize: '0.85rem', lineHeight: 1.4 }}>{r.content}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Sparse BM25 Search */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', color: 'var(--accent-pink)' }}>🔎 BM25 Search</h3>
              <span className="badge badge-pink">Sparse</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', maxHeight: '350px' }}>
              {bm25Results.map((r, idx) => (
                <div key={idx} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    <span>Rank #{idx + 1}</span>
                    <span>Score: <strong>{r.score?.toFixed(4)}</strong></span>
                  </div>
                  <div style={{ fontSize: '0.85rem', lineHeight: 1.4 }}>{r.content}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Hybrid RRF Search */}
          <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.1rem', color: 'var(--success)' }}>⚡ Hybrid (RRF)</h3>
              <span className="badge badge-teal">Unified</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', maxHeight: '350px' }}>
              {hybridResults.map((r, idx) => (
                <div key={idx} style={{ padding: '0.75rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                    <span>Rank #{idx + 1}</span>
                    <span>RRF: <strong>{r.rrfScore?.toFixed(4)}</strong></span>
                  </div>
                  <div style={{ fontSize: '0.85rem', lineHeight: 1.4 }}>{r.content}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

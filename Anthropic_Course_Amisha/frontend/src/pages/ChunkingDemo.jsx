import React, { useState } from 'react';
import axios from 'axios';

const SAMPLE_TEXT = `## INTRODUCTION TO CLAUDE
Claude is a family of large language models developed by Anthropic. Designed to be helpful, harmless, and honest, Claude is optimized for a wide variety of tasks including text processing, reasoning, coding, and analysis.

## UNDERSTANDING AGENTIC LOOPS
Agentic loops represent a major shift in how AI systems operate. Instead of a single input-to-output generation step, agentic loops allow the model to interact with its environment recursively. Claude evaluates tools, executes operations, parses the returned parameters, and updates its strategy.

## THE IMPORTANCE OF PROMPT CACHING
Prompt caching reduces response latency and lowers billing costs. By caching large, static components of a prompt, such as API definitions, documentation, or code context, subsequent queries can execute dramatically faster by reading from the cache memory state.`;

export default function ChunkingDemo() {
  const [text, setText] = useState(SAMPLE_TEXT);
  const [strategy, setStrategy] = useState('char');
  const [chunkSize, setChunkSize] = useState(150);
  const [chunkOverlap, setChunkOverlap] = useState(25);
  const [maxSentences, setMaxSentences] = useState(3);
  const [overlapSentences, setOverlapSentences] = useState(1);
  const [loading, setLoading] = useState(false);
  const [chunks, setChunks] = useState([]);
  const [error, setError] = useState(null);

  const handleRun = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLoading(true);
    setChunks([]);
    setError(null);

    try {
      const res = await axios.post('/api/rag/chunking/chunk', {
        text,
        strategy,
        chunkSize: parseInt(chunkSize, 10),
        chunkOverlap: parseInt(chunkOverlap, 10),
        maxSentences: parseInt(maxSentences, 10),
        overlapSentences: parseInt(overlapSentences, 10)
      });
      setChunks(res.data.chunks || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>✂️ RAG Document Chunking Strategy</h1>
      <p>
        Compare text-splitting strategies for RAG search indexing. Review how Character-based, Sentence-based, and Markdown Section-based chunking fragment documents.
      </p>

      <div className="grid-2">
        <form onSubmit={handleRun} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div>
            <label htmlFor="chunkSourceTextInput">Source Text to Chunk</label>
            <textarea
              id="chunkSourceTextInput"
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Paste text here..."
              style={{ minHeight: '180px' }}
            />
          </div>

          <div>
            <label htmlFor="chunkStrategySelect">Splitting Strategy</label>
            <select
              id="chunkStrategySelect"
              value={strategy}
              onChange={e => setStrategy(e.target.value)}
              style={{ marginBottom: '1rem' }}
            >
              <option value="char">Character Splitter</option>
              <option value="sentence">Sentence Splitter</option>
              <option value="section">Section/Markdown Header Splitter</option>
            </select>
          </div>

          {strategy === 'char' && (
            <div className="grid-2" style={{ gap: '1rem' }}>
              <div>
                <label htmlFor="chunkSizeInput">Chunk Size (chars)</label>
                <input
                  id="chunkSizeInput"
                  type="number"
                  value={chunkSize}
                  onChange={e => setChunkSize(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="chunkOverlapInput">Chunk Overlap</label>
                <input
                  id="chunkOverlapInput"
                  type="number"
                  value={chunkOverlap}
                  onChange={e => setChunkOverlap(e.target.value)}
                />
              </div>
            </div>
          )}

          {strategy === 'sentence' && (
            <div className="grid-2" style={{ gap: '1rem' }}>
              <div>
                <label htmlFor="maxSentencesInput">Max Sentences per Chunk</label>
                <input
                  id="maxSentencesInput"
                  type="number"
                  value={maxSentences}
                  onChange={e => setMaxSentences(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="overlapSentencesInput">Sentence Overlap</label>
                <input
                  id="overlapSentencesInput"
                  type="number"
                  value={overlapSentences}
                  onChange={e => setOverlapSentences(e.target.value)}
                />
              </div>
            </div>
          )}

          {strategy === 'section' && (
            <div style={{ padding: '0.5rem', background: 'rgba(99,102,241,0.05)', borderRadius: '6px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              ℹ️ Splitting relies on standard markdown header dividers (<code>## Heading</code>).
            </div>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Splitting...' : 'Compute Text Chunks ✂️'}
          </button>
        </form>

        <div>
          <div className="card" style={{ minHeight: '420px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3>📦 Generated Chunks ({chunks.length})</h3>
              <span className="badge badge-indigo">Output</span>
            </div>

            {error && (
              <div style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)', padding: '1rem', borderRadius: '6px', marginBottom: '1rem' }}>
                <p style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>
              </div>
            )}

            {chunks.length === 0 ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                Apply a strategy and split the text to view segment blocks.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', maxHeight: '420px', paddingRight: '0.25rem' }}>
                {chunks.map((c, idx) => (
                  <div key={idx} style={{
                    padding: '1rem',
                    background: 'rgba(255, 255, 255, 0.02)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    borderLeft: `3px solid hsl(${(idx * 60) % 360}, 70%, 60%)`,
                    animation: 'fadeIn 0.2s ease-out'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                      <strong>CHUNK #{idx + 1}</strong>
                      <span>{c.length} chars</span>
                    </div>
                    <div style={{ fontSize: '0.9rem', lineHeight: 1.5, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                      {c}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import axios from 'axios';

const SAMPLE_DOC = `ACME CORPORATION DEPOSIT SERVICE AGREEMENT
Last updated: August 14, 2025

1. ACCOUNT FEES AND APPLICABLE COSTS
The standard maintenance fee for commercial check routing accounts is $45.00 per month, billed on the last business day of each billing cycle. If the account maintains an average daily balance above $25,000, this fee is waived. Standard ACH processing transactions are free for the first 500 events, after which a transaction fee of $0.15 per event applies.

2. OVERDRAFT PROTECTION RULES
Overdraft processing charges are incurred at a flat rate of $35.00 per individual overdraft item, capped at a maximum of five overdraft fees per account per calendar day. Overdraft services can be deactivated by the account holder at any time by calling support at 1-800-555-0199 or sending a secure portal request.

3. DISPUTE RESOLUTION AND ARBITRATION
All disputes relating to checking deposits, ACH transfers, or account fees must be resolved through binding arbitration in Wilmington, Delaware. The user waives all rights to participate in class actions. Arbitration filings must be registered within 180 days of the dispute's initial occurrence.`;

export default function CitationsDemo() {
  const [docText, setDocText] = useState(SAMPLE_DOC);
  const [question, setQuestion] = useState('What are the account fees and how can they be waived?');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState([]);
  const [error, setError] = useState(null);
  const [activeCitation, setActiveCitation] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!docText.trim() || !question.trim()) return;

    setLoading(true);
    setResult([]);
    setError(null);
    setActiveCitation(null);

    try {
      const res = await axios.post('/api/citations/query', {
        documentText: docText,
        question,
        title: 'Acme Deposit Agreement'
      });
      setResult(res.data.result || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <h1>📌 Document Q&A with Citations</h1>
      <p>
        Claude can perform targeted QA on text documents while extracting exact citation ranges. Hover over or click on citation tags below to see the source ranges.
      </p>

      <div className="grid-2">
        {/* Document Pane */}
        <div className="card">
          <label htmlFor="sourceDocument">Source Document Text</label>
          <textarea
            id="sourceDocument"
            value={docText}
            onChange={e => setDocText(e.target.value)}
            placeholder="Paste source document here..."
            style={{ height: '350px', fontFamily: 'var(--font-sans)', fontSize: '0.9rem', lineHeight: 1.5 }}
          />
        </div>

        {/* Q&A / Citation Pane */}
        <div>
          <form onSubmit={handleSubmit} className="card">
            <label htmlFor="questionInput">Ask a Question</label>
            <input
              id="questionInput"
              type="text"
              value={question}
              onChange={e => setQuestion(e.target.value)}
              placeholder="e.g., What is the overdraft fee cap?"
              style={{ marginBottom: '1rem' }}
            />
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Consulting Document...' : 'Ask Claude 🔍'}
            </button>
          </form>

          {error && (
            <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
              <h3 style={{ color: 'var(--danger)' }}>Error</h3>
              <p>{error}</p>
            </div>
          )}

          {result.length > 0 && (
            <div className="card">
              <h3>Claude's Answer</h3>
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {result.map((block, bIdx) => (
                  <div key={bIdx} style={{ lineHeight: 1.6 }}>
                    {block.text}
                    {block.citations && block.citations.map((cit, cIdx) => (
                      <span
                        key={cIdx}
                        onClick={() => setActiveCitation(cit)}
                        style={{
                          marginLeft: '0.25rem',
                          padding: '0.1rem 0.35rem',
                          background: 'var(--primary)',
                          borderRadius: '4px',
                          color: '#fff',
                          fontSize: '0.75rem',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          display: 'inline-block',
                          transition: 'transform 0.15s'
                        }}
                        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
                        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                        title={`Source: "${cit.cited_text}"`}
                      >
                        [{cIdx + 1}]
                      </span>
                    ))}
                  </div>
                ))}
              </div>

              {/* Active Citation Card */}
              {activeCitation && (
                <div style={{
                  marginTop: '1.5rem',
                  padding: '1rem',
                  background: 'rgba(99, 102, 241, 0.08)',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--primary)',
                  animation: 'fadeIn 0.2s ease-out'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <strong style={{ fontSize: '0.85rem', color: 'var(--accent-cyan)' }}>
                      📍 CITATION SOURCE ({activeCitation.start_index} - {activeCitation.end_index})
                    </strong>
                    <button
                      onClick={() => setActiveCitation(null)}
                      style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem' }}
                    >
                      ✕
                    </button>
                  </div>
                  <blockquote style={{
                    fontStyle: 'italic',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    borderLeft: '2px solid var(--accent-cyan)',
                    paddingLeft: '0.75rem',
                    lineHeight: 1.4
                  }}>
                    "{activeCitation.cited_text}"
                  </blockquote>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

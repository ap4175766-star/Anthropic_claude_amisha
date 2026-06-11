import React, { useState } from 'react';
import axios from 'axios';

export default function PromptEvalsDemo() {
  const [domain, setDomain] = useState('AWS Serverless');
  const [taskCount, setTaskCount] = useState(3);
  const [tasks, setTasks] = useState([
    { task: 'Write a Python function to upload a file to S3 bucket.' },
    { task: 'Create a regex to validate an S3 bucket name.' },
    { task: 'Write a JSON policy to allow public read access to a specific S3 key.' }
  ]);
  const [systemPrompt, setSystemPrompt] = useState('You are a concise Cloud Engineer. Provide the direct technical solution with zero extra conversational introductory text.');
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState(null);

  const handleGenerateDataset = async (e) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    setResults([]);

    try {
      const res = await axios.post('/api/prompt-evals/generate-dataset', {
        domain,
        count: parseInt(taskCount, 10)
      });
      
      let parsedTasks = [];
      if (Array.isArray(res.data.dataset)) {
        parsedTasks = res.data.dataset;
      } else if (typeof res.data.dataset === 'string') {
        try {
          parsedTasks = JSON.parse(res.data.dataset);
        } catch {
          parsedTasks = [{ task: res.data.dataset }];
        }
      } else {
        parsedTasks = [{ task: JSON.stringify(res.data.dataset) }];
      }

      setTasks(parsedTasks);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleEvaluate = async (e) => {
    e.preventDefault();
    if (tasks.length === 0) return;

    setEvaluating(true);
    setResults([]);
    setError(null);

    try {
      const res = await axios.post('/api/prompt-evals/evaluate', {
        systemPrompt,
        tasks
      });
      setResults(res.data.results || []);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="container">
      <h1>📊 Prompt Evaluation Workbench</h1>
      <p>
        Systematically test and evaluate system prompts. Generate custom task datasets using Claude, run your prompt against all tasks, and score token sizes and completion formats.
      </p>

      <div className="grid-2">
        {/* Dataset Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <form onSubmit={handleGenerateDataset} className="card">
            <h3>1. Generate Evaluation Dataset</h3>
            <div className="grid-2" style={{ gap: '1rem', margin: '1rem 0' }}>
              <div>
                <label htmlFor="evalDomainInput">Target Domain</label>
                <input
                  id="evalDomainInput"
                  type="text"
                  value={domain}
                  onChange={e => setDomain(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="evalCountInput">Task Count</label>
                <input
                  id="evalCountInput"
                  type="number"
                  min="1"
                  max="10"
                  value={taskCount}
                  onChange={e => setTaskCount(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-secondary" disabled={generating} style={{ width: '100%' }}>
              {generating ? 'Generating Dataset...' : 'Generate New Dataset 📊'}
            </button>
          </form>

          <div className="card">
            <h3>Active Evaluation Tasks</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem', maxHeight: '300px', overflowY: 'auto' }}>
              {tasks.map((t, idx) => (
                <div key={idx} style={{
                  padding: '0.75rem',
                  background: 'rgba(255, 255, 255, 0.02)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.9rem',
                  color: 'var(--text-secondary)'
                }}>
                  <strong>Task #{idx + 1}:</strong> {t.task}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Evaluation Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <form onSubmit={handleEvaluate} className="card">
            <h3>2. Run System Prompt Evaluation</h3>
            <div style={{ margin: '1rem 0' }}>
              <label htmlFor="evalSystemPromptInput">System Prompt Candidates</label>
              <textarea
                id="evalSystemPromptInput"
                value={systemPrompt}
                onChange={e => setSystemPrompt(e.target.value)}
                placeholder="Instruct Claude on output formatting, style, or rules..."
                style={{ minHeight: '110px' }}
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={evaluating || tasks.length === 0} style={{ width: '100%' }}>
              {evaluating ? 'Running Batch Evals...' : 'Run Evaluator Batch 🚀'}
            </button>
          </form>

          {error && (
            <div className="card" style={{ borderLeft: '4px solid var(--danger)', background: 'rgba(239, 68, 68, 0.05)' }}>
              <h3 style={{ color: 'var(--danger)' }}>Error</h3>
              <p>{error}</p>
            </div>
          )}
        </div>
      </div>

      {results.length > 0 && (
        <div className="card" style={{ marginTop: '1.5rem' }}>
          <h3>📋 Evaluation Run Results</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.5rem' }}>
            {results.map((res, idx) => (
              <div key={idx} style={{
                background: 'rgba(0,0,0,0.15)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-lg)',
                padding: '1.25rem',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  <span style={{ fontWeight: 700, color: 'var(--accent-cyan)' }}>Task: "{res.task}"</span>
                  <span className="badge badge-indigo" style={{ fontSize: '0.7rem' }}>
                    In: {res.tokens?.input_tokens} | Out: {res.tokens?.output_tokens}
                  </span>
                </div>
                <pre className="code-block" style={{ margin: 0, whiteSpace: 'pre-wrap', maxHeight: '180px', overflowY: 'auto' }}>
                  {res.response}
                </pre>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

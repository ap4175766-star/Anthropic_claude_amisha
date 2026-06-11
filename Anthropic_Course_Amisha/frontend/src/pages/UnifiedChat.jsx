import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Sparkles, Brain, Trash2, Paperclip, Send, Loader2, Wrench, Image as ImageIcon } from 'lucide-react';

export default function UnifiedChat() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // Advanced features
  const [useThinking, setUseThinking] = useState(false);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      setImageFile(selectedFile);
      setImagePreview(URL.createObjectURL(selectedFile));
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };

  const handleReset = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await axios.get('/api/unified/reset');
      setMessages([]);
      clearImage();
    } catch (err) {
      setError('Failed to clear chat history');
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if ((!query.trim() && !imageFile) || loading) return;

    const userMsg = query;
    setQuery('');
    setLoading(true);
    setError(null);

    // Optimistically add user message
    const newMsg = { role: 'user', content: [] };
    if (imagePreview) {
      newMsg.content.push({ type: 'image', preview: imagePreview });
    }
    if (userMsg.trim()) {
      newMsg.content.push({ type: 'text', text: userMsg });
    }
    setMessages(prev => [...prev, newMsg]);

    const formData = new FormData();
    formData.append('query', userMsg);
    formData.append('thinking', useThinking);
    if (imageFile) {
      formData.append('image', imageFile);
    }
    
    clearImage();

    try {
      const response = await fetch('http://localhost:5000/api/unified/chat', {
        method: 'POST',
        body: formData,
      });

      if (!response.body) throw new Error('No readable stream');
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');

      let currentResponse = { role: 'assistant', content: [] };
      setMessages(prev => [...prev, currentResponse]);

      let accumulatedText = '';
      let isThinking = false;
      let accumulatedThinking = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\\n\\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.replace('data: ', '').trim();
          if (!jsonStr) continue;

          try {
            const data = JSON.parse(jsonStr);

            if (data.type === 'error') {
              setError(data.message);
              break;
            }

            if (data.type === 'thinking_start') {
              isThinking = true;
              currentResponse.content.push({ type: 'thinking', thinking: '' });
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { ...currentResponse };
                return updated;
              });
            } else if (data.type === 'thinking_delta') {
              accumulatedThinking += data.thinking;
              const thinkingBlock = currentResponse.content.find(c => c.type === 'thinking');
              if (thinkingBlock) thinkingBlock.thinking = accumulatedThinking;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { ...currentResponse };
                return updated;
              });
            } else if (data.type === 'thinking_end') {
              isThinking = false;
            } else if (data.type === 'text') {
              accumulatedText += data.text;
              let textBlock = currentResponse.content.find(c => c.type === 'text');
              if (!textBlock) {
                textBlock = { type: 'text', text: '' };
                currentResponse.content.push(textBlock);
              }
              textBlock.text = accumulatedText;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { ...currentResponse };
                return updated;
              });
            } else if (data.type === 'tool_start') {
              currentResponse.content.push({ type: 'tool_use', name: data.name, input: '' });
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { ...currentResponse };
                return updated;
              });
            } else if (data.type === 'tool_json') {
              const toolBlocks = currentResponse.content.filter(c => c.type === 'tool_use');
              if (toolBlocks.length > 0) {
                const currentTool = toolBlocks[toolBlocks.length - 1];
                currentTool.input += data.partial;
              }
            } else if (data.type === 'tool_result') {
              const toolResultMsg = { role: 'user', content: [{ type: 'tool_result', name: data.name, result: data.result }] };
              setMessages(prev => [...prev, toolResultMsg]);
              
              currentResponse = { role: 'assistant', content: [] };
              accumulatedText = '';
              accumulatedThinking = '';
              setMessages(prev => [...prev, currentResponse]);
            }

          } catch (e) {
            // Ignore parse errors from partial streams
          }
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ display: 'flex', flexDirection: 'column', height: '100%', maxHeight: 'calc(100vh - 5rem)', padding: '0 1rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ background: 'var(--primary)', color: '#fff', padding: '0.5rem', borderRadius: 'var(--radius-md)' }}>
            <Sparkles size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600 }}>Unified Master Agent</h1>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Features: Vision, Thinking Mode, Tool Use, & Slash Commands</p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <label style={{ 
            display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', 
            background: useThinking ? '#eff6ff' : '#f9fafb',
            border: `1px solid ${useThinking ? '#bfdbfe' : 'var(--border-color)'}`,
            padding: '0.5rem 1rem', borderRadius: 'var(--radius-full)', transition: 'all 0.2s'
          }}>
            <input 
              type="checkbox" 
              checked={useThinking} 
              onChange={e => setUseThinking(e.target.checked)} 
              disabled={loading}
              style={{ width: 'auto', margin: 0, accentColor: 'var(--primary)' }}
            />
            <span style={{ fontSize: '0.875rem', fontWeight: 500, color: useThinking ? '#1d4ed8' : 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Brain size={16} /> Thinking Mode
            </span>
          </label>
          <button onClick={handleReset} className="btn btn-secondary" disabled={loading} style={{ padding: '0.5rem 1rem' }}>
            <Trash2 size={16} /> Clear
          </button>
        </div>
      </div>

      <div className="chat-container" style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#ffffff', borderRadius: '16px', border: '1px solid var(--border-color)', boxShadow: 'var(--shadow-sm)' }}>
        <div className="chat-messages" style={{ flex: 1, overflowY: 'auto', padding: '1.5rem 2rem' }}>
          {messages.length === 0 ? (
            <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', height: '100%' }}>
              <div style={{ textAlign: 'center', maxWidth: 400 }}>
                <Sparkles size={48} style={{ color: '#d1d5db', marginBottom: '1rem' }} />
                <h3 style={{ fontSize: '1.25rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Welcome to the Master Agent</h3>
                <p style={{ fontSize: '0.9rem' }}>Try slash commands like <strong>/help</strong> or <strong>/clear</strong>.</p>
                <p style={{ fontSize: '0.9rem' }}>Upload an image using the button below to test Vision, or ask it to read local files.</p>
              </div>
            </div>
          ) : (
            messages.map((m, idx) => {
              if (m.content.length === 0) return null;
              
              return (
                <div key={idx} className={`message-bubble ${m.role === 'user' ? 'message-user' : 'message-assistant'}`}>
                  {m.content.map((block, i) => {
                    if (block.type === 'text') {
                      return <div key={i} style={{ whiteSpace: 'pre-wrap' }}>{block.text}</div>;
                    }
                    if (block.type === 'image') {
                      return (
                        <div key={i} style={{ marginBottom: '0.5rem' }}>
                          <img src={block.preview} alt="User upload" style={{ maxWidth: '300px', borderRadius: '8px', border: '1px solid var(--border-color)' }} />
                        </div>
                      );
                    }
                    if (block.type === 'thinking') {
                      return (
                        <div key={i} style={{ 
                          margin: '0.5rem 0', 
                          padding: '1rem', 
                          background: '#f9fafb', 
                          borderLeft: '3px solid #d1d5db',
                          borderRadius: '0 8px 8px 0',
                          fontSize: '0.875rem',
                          color: 'var(--text-secondary)'
                        }}>
                          <div style={{ fontWeight: 600, color: '#6b7280', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Brain size={16} /> Thought Process
                          </div>
                          <div style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-mono)' }}>{block.thinking}</div>
                        </div>
                      );
                    }
                    if (block.type === 'tool_use') {
                      return (
                        <div key={i} style={{ margin: '0.5rem 0', padding: '0.75rem', background: '#eff6ff', borderRadius: '8px', color: '#1d4ed8', fontSize: '0.875rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 500 }}>
                            <Wrench size={16} /> Executing: {block.name}
                          </div>
                          {block.input && <div style={{ fontSize: '0.8rem', opacity: 0.8, fontFamily: 'var(--font-mono)' }}>{block.input}</div>}
                        </div>
                      );
                    }
                    if (block.type === 'tool_result') {
                      return (
                        <div key={i} style={{ fontSize: '0.85rem', fontFamily: 'var(--font-mono)', background: '#f3f4f6', padding: '0.75rem', borderRadius: '8px', overflowX: 'auto', border: '1px solid #e5e7eb' }}>
                          <div style={{ fontWeight: 600, marginBottom: '0.5rem', color: '#4b5563' }}>Output from {block.name}:</div>
                          <div style={{ color: '#111827' }}>
                            {typeof block.result === 'string' ? block.result.substring(0, 500) + (block.result.length > 500 ? '...\n(truncated)' : '') : JSON.stringify(block.result)}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })}
                </div>
              );
            })
          )}
          {loading && (
            <div className="message-bubble message-assistant" style={{ fontStyle: 'italic', color: 'var(--text-muted)', display: 'flex', gap: '0.75rem', alignItems: 'center', padding: '1rem' }}>
              <Loader2 size={18} className="spin" />
              Agent is working...
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {error && (
          <div style={{ margin: '0 1.5rem', padding: '1rem', background: '#fef2f2', color: '#b91c1c', borderRadius: '8px', border: '1px solid #fca5a5', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <strong>Error:</strong> {error}
          </div>
        )}

        <div style={{ padding: '1.25rem 2rem', background: '#f9fafb', borderTop: '1px solid var(--border-color)' }}>
          {imagePreview && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.5rem', background: '#ffffff', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '0.75rem', width: 'max-content' }}>
              <img src={imagePreview} alt="Preview" style={{ height: '36px', borderRadius: '4px' }} />
              <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontWeight: 500 }}>{imageFile?.name}</span>
              <button onClick={clearImage} style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer', padding: '0.2rem', display: 'flex' }}>
                <Trash2 size={16} />
              </button>
            </div>
          )}
          
          <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', background: '#ffffff', border: '1px solid var(--border-color)', padding: '0.5rem', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
            <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.5rem', color: '#6b7280', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s' }} title="Attach Image" className="hover-bg-gray">
              <input type="file" accept="image/*" onChange={handleFileChange} style={{ display: 'none' }} />
              <ImageIcon size={20} />
            </label>
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Ask anything, upload an image, or use /help..."
              disabled={loading}
              style={{ flex: 1, border: 'none', background: 'transparent', boxShadow: 'none', padding: '0.5rem', fontSize: '0.95rem' }}
            />
            <button type="submit" style={{ 
              background: loading || (!query.trim() && !imageFile) ? '#e5e7eb' : 'var(--primary)', 
              color: loading || (!query.trim() && !imageFile) ? '#9ca3af' : '#ffffff', 
              border: 'none', borderRadius: '8px', padding: '0.5rem', cursor: loading || (!query.trim() && !imageFile) ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s'
            }} disabled={loading || (!query.trim() && !imageFile)}>
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
      <style>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .hover-bg-gray:hover {
          background-color: #f3f4f6;
          color: #111827;
        }
        input[type="text"]:focus {
          box-shadow: none !important;
        }
      `}</style>
    </div>
  );
}

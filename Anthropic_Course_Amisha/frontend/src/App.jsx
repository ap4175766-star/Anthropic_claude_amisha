import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  Bot, Sparkles, Wrench, Brain, Image as ImageIcon, Pin, Zap, 
  Activity, Search, BarChart, Edit, Scissors, Database, FileText,
  ChevronRight
} from 'lucide-react';

// Notebook demos
import ToolsDemo from './pages/ToolsDemo.jsx';
import ThinkingDemo from './pages/ThinkingDemo.jsx';
import ImagesDemo from './pages/ImagesDemo.jsx';
import CitationsDemo from './pages/CitationsDemo.jsx';
import CachingDemo from './pages/CachingDemo.jsx';
import StreamingDemo from './pages/StreamingDemo.jsx';
import WebSearchDemo from './pages/WebSearchDemo.jsx';
import PromptEvalsDemo from './pages/PromptEvalsDemo.jsx';
import TextEditorDemo from './pages/TextEditorDemo.jsx';

// RAG demos
import ChunkingDemo from './pages/ChunkingDemo.jsx';
import RagDemo from './pages/RagDemo.jsx';

// Project 2: MCP Chat
import MCPChatDemo from './pages/MCPChatDemo.jsx';

// Project 3: Document Tools
import DocumentToolsDemo from './pages/DocumentToolsDemo.jsx';

// Unified Master Agent
import UnifiedChat from './pages/UnifiedChat.jsx';

const navGroups = [
  {
    label: 'Master Agent',
    links: [
      { to: '/unified', label: 'Unified Chat', icon: Sparkles },
    ],
  },
  {
    label: 'Notebook Demos',
    links: [
      { to: '/tools',       label: 'Tools', icon: Wrench },
      { to: '/thinking',    label: 'Thinking', icon: Brain },
      { to: '/images',      label: 'Images', icon: ImageIcon },
      { to: '/citations',   label: 'Citations', icon: Pin },
      { to: '/caching',     label: 'Caching', icon: Zap },
      { to: '/streaming',   label: 'Streaming', icon: Activity },
      { to: '/web-search',  label: 'Web Search', icon: Search },
      { to: '/prompt-evals',label: 'Prompt Evals', icon: BarChart },
      { to: '/text-editor', label: 'Text Editor', icon: Edit },
    ],
  },
  {
    label: 'RAG Pipeline',
    links: [
      { to: '/chunking', label: 'Chunking', icon: Scissors },
      { to: '/rag',      label: 'Vector / Hybrid', icon: Database },
    ],
  },
  {
    label: 'Projects',
    links: [
      { to: '/mcp-chat',       label: 'MCP Chat', icon: Bot },
      { to: '/document-tools', label: 'Document Tools', icon: FileText },
    ],
  },
];

export default function App() {
  const location = useLocation();
  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'var(--font-sans)', backgroundColor: 'var(--bg-main)' }}>
      {/* Sidebar */}
      <nav style={{ 
        width: 260, 
        background: 'var(--bg-sidebar)', 
        borderRight: '1px solid var(--border-color)',
        color: 'var(--text-primary)', 
        padding: '2rem 1.25rem', 
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '2rem'
      }}>
        <Link to="/" style={{ textDecoration: 'none', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ background: 'var(--primary)', color: '#fff', padding: '0.5rem', borderRadius: 'var(--radius-md)' }}>
            <Bot size={24} />
          </div>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 600, margin: 0, letterSpacing: '-0.025em' }}>
            AI Explorer
          </h2>
        </Link>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1, overflowY: 'auto' }}>
          {navGroups.map(group => (
            <div key={group.label}>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', paddingLeft: '0.5rem' }}>
                {group.label}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                {group.links.map(link => {
                  const isActive = location.pathname === link.to;
                  const Icon = link.icon;
                  return (
                    <Link key={link.to} to={link.to} style={{
                      display: 'flex', 
                      alignItems: 'center',
                      gap: '0.75rem',
                      padding: '0.5rem 0.75rem', 
                      borderRadius: 'var(--radius-md)',
                      color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                      background: isActive ? 'var(--bg-active)' : 'transparent',
                      textDecoration: 'none', 
                      fontSize: '0.875rem',
                      fontWeight: isActive ? 500 : 400,
                      transition: 'all var(--transition-fast)'
                    }}>
                      <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                      {link.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </nav>

      {/* Main content */}
      <main style={{ flex: 1, padding: '2.5rem 3rem', background: 'var(--bg-main)', overflowY: 'auto' }}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/tools"        element={<ToolsDemo />} />
          <Route path="/thinking"     element={<ThinkingDemo />} />
          <Route path="/images"       element={<ImagesDemo />} />
          <Route path="/citations"    element={<CitationsDemo />} />
          <Route path="/caching"      element={<CachingDemo />} />
          <Route path="/streaming"    element={<StreamingDemo />} />
          <Route path="/web-search"   element={<WebSearchDemo />} />
          <Route path="/prompt-evals" element={<PromptEvalsDemo />} />
          <Route path="/text-editor"  element={<TextEditorDemo />} />
          <Route path="/chunking"     element={<ChunkingDemo />} />
          <Route path="/rag"          element={<RagDemo />} />
          <Route path="/mcp-chat"     element={<MCPChatDemo />} />
          <Route path="/document-tools" element={<DocumentToolsDemo />} />
          <Route path="/unified"      element={<UnifiedChat />} />
        </Routes>
      </main>
    </div>
  );
}

function Home() {
  const cards = [
    { icon: Sparkles, title: 'Unified Master', path: '/unified', desc: 'Combines Vision, Thinking, Tools, and Chat.' },
    { icon: Wrench, title: 'Tools', path: '/tools', desc: 'Agentic loop with datetime, reminders, & batch schemas.' },
    { icon: Brain, title: 'Thinking', path: '/thinking', desc: 'Extended reasoning with configurable thinking budgets.' },
    { icon: ImageIcon, title: 'Images', path: '/images', desc: 'Vision analysis of satellite imagery for risk rating.' },
    { icon: Pin, title: 'Citations', path: '/citations', desc: 'Document Q&A showing inline source references.' },
    { icon: Zap, title: 'Caching', path: '/caching', desc: 'Prompt & tool cache-control metrics comparison.' },
    { icon: Activity, title: 'Streaming', path: '/streaming', desc: 'Real-time token streaming and tool event feedback.' },
    { icon: Search, title: 'Web Search', path: '/web-search', desc: 'Domain-scoped web search tool integration.' },
    { icon: BarChart, title: 'Prompt Evals', path: '/prompt-evals', desc: 'Automatic dataset generation and prompt scoring.' },
    { icon: Edit, title: 'Text Editor', path: '/text-editor', desc: 'Virtual programming console with edit tool feedback.' },
    { icon: Scissors, title: 'Chunking', path: '/chunking', desc: 'Comparison of character, sentence, and section splitting.' },
    { icon: Database, title: 'RAG Retrieval', path: '/rag', desc: 'Cos-similarity vector, BM25, and hybrid RRF retrieval.' },
    { icon: Bot, title: 'MCP Chat', path: '/mcp-chat', desc: 'Interactive agent supporting @doc search and commands.' },
    { icon: FileText, title: 'Doc Convert', path: '/document-tools', desc: 'PDF/DOCX binary documents to markdown parser.' },
  ];

  return (
    <div className="container" style={{ maxWidth: 1000, margin: '0 auto' }}>
      <div style={{ marginBottom: '3rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '1rem', letterSpacing: '-0.025em' }}>
          Claude API Explorer
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.125rem', maxWidth: 600 }}>
          A complete MERN stack conversion of the Claude API course notebooks, including agentic loops, prompt caching, reasoning models, custom tools, and document processing pipelines.
        </p>
      </div>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.path} to={card.path} style={{ textDecoration: 'none' }}>
              <div className="card" style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '1.5rem', gap: '1rem' }}>
                <div style={{ 
                  background: 'var(--bg-active)', 
                  width: '48px', 
                  height: '48px', 
                  borderRadius: '12px', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  color: 'var(--primary)'
                }}>
                  <Icon size={24} strokeWidth={2} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.5rem' }}>
                    {card.title}
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5, margin: 0 }}>
                    {card.desc}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

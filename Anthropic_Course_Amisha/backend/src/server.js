import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();

// Notebook routes
import toolsRouter from './routes/notebooks/tools.js';
import thinkingRouter from './routes/notebooks/thinking.js';
import imagesRouter from './routes/notebooks/images.js';
import citationsRouter from './routes/notebooks/citations.js';
import cachingRouter from './routes/notebooks/caching.js';
import streamingRouter from './routes/notebooks/streaming.js';
import webSearchRouter from './routes/notebooks/webSearch.js';
import codeExecRouter from './routes/notebooks/codeExecution.js';
import promptEvalsRouter from './routes/notebooks/promptEvals.js';
import textEditorRouter from './routes/notebooks/textEditor.js';
import unifiedChatRouter from './routes/notebooks/unifiedChat.js';

// RAG routes
import chunkingRouter from './routes/notebooks/rag/chunking.js';
import embeddingsRouter from './routes/notebooks/rag/embeddings.js';
import vectordbRouter from './routes/notebooks/rag/vectordb.js';
import bm25Router from './routes/notebooks/rag/bm25.js';
import hybridRouter from './routes/notebooks/rag/hybrid.js';

// MCP Chat routes
import mcpChatRouter from './routes/mcpChat.js';

// Document Tools routes
import documentToolsRouter from './routes/documentTools.js';

const app = express();
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json({ limit: '50mb' }));

// Project 1: Notebooks
app.use('/api/tools',        toolsRouter);
app.use('/api/thinking',     thinkingRouter);
app.use('/api/images',       imagesRouter);
app.use('/api/citations',    citationsRouter);
app.use('/api/caching',      cachingRouter);
app.use('/api/streaming',    streamingRouter);
app.use('/api/web-search',   webSearchRouter);
app.use('/api/code-exec',    codeExecRouter);
app.use('/api/prompt-evals', promptEvalsRouter);
app.use('/api/text-editor',  textEditorRouter);
app.use('/api/unified',      unifiedChatRouter);

// RAG pipeline
app.use('/api/rag/chunking',   chunkingRouter);
app.use('/api/rag/embeddings', embeddingsRouter);
app.use('/api/rag/vectordb',   vectordbRouter);
app.use('/api/rag/bm25',       bm25Router);
app.use('/api/rag/hybrid',     hybridRouter);

// Project 2: MCP Chat
app.use('/api/mcp', mcpChatRouter);

// Project 3: Document Tools
app.use('/api/documents', documentToolsRouter);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));

// Trigger restart

// routes/notebooks/rag/vectordb.js — equivalent of 003_vectordb.ipynb
import express from 'express';
import VectorIndex from '../../../utils/vectorIndex.js';
import { chunkBySection } from '../../../utils/chunking.js';
import { generateSimpleEmbedding } from './embeddings.js';

const router = express.Router();

// In-memory store per session
const stores = new Map();

function getStore(sessionId = 'default') {
  if (!stores.has(sessionId)) {
    stores.set(sessionId, new VectorIndex('cosine', (text) => {
      if (Array.isArray(text)) return text.map(generateSimpleEmbedding);
      return generateSimpleEmbedding(text);
    }));
  }
  return stores.get(sessionId);
}

// POST /api/rag/vectordb/index — chunk text and add to vector store
router.post('/index', async (req, res) => {
  try {
    const { text, sessionId = 'default' } = req.body;
    if (!text) return res.status(400).json({ error: 'text is required' });

    const store = getStore(sessionId);
    const chunks = chunkBySection(text);
    await store.addDocuments(chunks.map(c => ({ content: c })));

    res.json({ indexed: chunks.length, total: store.length, sessionId });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/rag/vectordb/search — search the vector store
router.post('/search', async (req, res) => {
  try {
    const { query, k = 2, sessionId = 'default' } = req.body;
    if (!query) return res.status(400).json({ error: 'query is required' });

    const store = getStore(sessionId);
    if (store.length === 0) return res.status(400).json({ error: 'No documents indexed yet. POST to /index first.' });

    const results = await store.search(query, k);
    res.json({ results: results.map(([doc, dist]) => ({ content: doc.content, distance: dist })) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DELETE /api/rag/vectordb/clear
router.delete('/clear', (req, res) => {
  const { sessionId = 'default' } = req.body;
  stores.delete(sessionId);
  res.json({ cleared: true });
});

export default router;

// routes/notebooks/rag/bm25.js — equivalent of 004_bm25.ipynb
import express from 'express';
import BM25Index from '../../../utils/bm25Index.js';
import { chunkBySection } from '../../../utils/chunking.js';

const router = express.Router();
const stores = new Map();

function getStore(sessionId = 'default') {
  if (!stores.has(sessionId)) stores.set(sessionId, new BM25Index());
  return stores.get(sessionId);
}

// POST /api/rag/bm25/index
router.post('/index', (req, res) => {
  try {
    const { text, sessionId = 'default' } = req.body;
    if (!text) return res.status(400).json({ error: 'text is required' });

    const store = getStore(sessionId);
    const chunks = chunkBySection(text);
    store.addDocuments(chunks.map(c => ({ content: c })));

    res.json({ indexed: chunks.length, total: store.length, sessionId });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/rag/bm25/search
router.post('/search', (req, res) => {
  try {
    const { query, k = 2, sessionId = 'default' } = req.body;
    if (!query) return res.status(400).json({ error: 'query is required' });

    const store = getStore(sessionId);
    if (store.length === 0) return res.status(400).json({ error: 'No documents indexed yet.' });

    const results = store.search(query, k);
    res.json({ results: results.map(([doc, score]) => ({ content: doc.content, score })) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;

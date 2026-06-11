// routes/notebooks/rag/hybrid.js — equivalent of 005_hybrid.ipynb
import express from 'express';
import VectorIndex from '../../../utils/vectorIndex.js';
import BM25Index from '../../../utils/bm25Index.js';
import HybridRetriever from '../../../utils/hybridRetriever.js';
import { chunkBySection } from '../../../utils/chunking.js';
import { generateSimpleEmbedding } from './embeddings.js';

const router = express.Router();
const retrievers = new Map();

function getRetriever(sessionId = 'default') {
  if (!retrievers.has(sessionId)) {
    const vectorIndex = new VectorIndex('cosine', (text) => {
      if (Array.isArray(text)) return text.map(generateSimpleEmbedding);
      return generateSimpleEmbedding(text);
    });
    const bm25Index = new BM25Index();
    retrievers.set(sessionId, new HybridRetriever(bm25Index, vectorIndex));
  }
  return retrievers.get(sessionId);
}

// POST /api/rag/hybrid/index — chunk and index with both BM25 + Vector
router.post('/index', async (req, res) => {
  try {
    const { text, sessionId = 'default' } = req.body;
    if (!text) return res.status(400).json({ error: 'text is required' });

    const retriever = getRetriever(sessionId);
    const chunks = chunkBySection(text);
    await retriever.addDocuments(chunks.map(c => ({ content: c })));

    res.json({ indexed: chunks.length, sessionId });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/rag/hybrid/search — RRF search across both indexes
router.post('/search', async (req, res) => {
  try {
    const { query, k = 2, kRrf = 60, sessionId = 'default' } = req.body;
    if (!query) return res.status(400).json({ error: 'query is required' });

    const retriever = getRetriever(sessionId);
    const results = await retriever.search(query, k, kRrf);

    res.json({ results: results.map(([doc, score]) => ({ content: doc.content, rrfScore: score })) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;

// routes/notebooks/rag/embeddings.js — equivalent of 002_embeddings.ipynb
// Uses a simple cosine-compatible embedding via text similarity scoring
// In production, replace generateEmbedding with VoyageAI or OpenAI embeddings
import express from 'express';
import { chunkBySection } from '../../../utils/chunking.js';

const router = express.Router();

// Simple deterministic embedding using character frequency vectors (no external API needed)
// Replace with: import voyageai and call client.embed() for production use
function generateSimpleEmbedding(text, dims = 128) {
  const vector = new Array(dims).fill(0);
  const normalized = text.toLowerCase();
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    vector[code % dims] += 1;
  }
  // L2 normalize
  const mag = Math.sqrt(vector.reduce((s, x) => s + x * x, 0)) || 1;
  return vector.map(x => x / mag);
}

// POST /api/rag/embeddings/generate
router.post('/generate', (req, res) => {
  try {
    const { text, inputType = 'query' } = req.body;
    if (!text) return res.status(400).json({ error: 'text is required' });

    const texts = Array.isArray(text) ? text : [text];
    const embeddings = texts.map(t => generateSimpleEmbedding(t));

    res.json({
      embeddings: Array.isArray(text) ? embeddings : embeddings[0],
      model: 'simple-char-frequency-128d',
      note: 'Replace with VoyageAI voyage-3-large for production use',
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/rag/embeddings/chunk-and-embed
// Chunk a document by section then embed all chunks
router.post('/chunk-and-embed', (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ error: 'text is required' });

    const chunks = chunkBySection(text);
    const embeddings = chunks.map(chunk => ({
      content: chunk,
      embedding: generateSimpleEmbedding(chunk),
    }));

    res.json({ chunks: embeddings, count: embeddings.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export { generateSimpleEmbedding };
export default router;

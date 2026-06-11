// routes/notebooks/rag/chunking.js — equivalent of 001_chunking.ipynb
import express from 'express';
import { chunkByChar, chunkBySentence, chunkBySection } from '../../../utils/chunking.js';

const router = express.Router();

// POST /api/rag/chunking/chunk
router.post('/chunk', (req, res) => {
  try {
    const { text, strategy = 'char', chunkSize = 150, chunkOverlap = 20,
            maxSentences = 5, overlapSentences = 1 } = req.body;

    if (!text) return res.status(400).json({ error: 'text is required' });

    let chunks;
    switch (strategy) {
      case 'char':     chunks = chunkByChar(text, chunkSize, chunkOverlap); break;
      case 'sentence': chunks = chunkBySentence(text, maxSentences, overlapSentences); break;
      case 'section':  chunks = chunkBySection(text); break;
      default: return res.status(400).json({ error: 'strategy must be char, sentence, or section' });
    }

    res.json({ chunks, count: chunks.length, strategy });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;

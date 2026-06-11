// routes/notebooks/citations.js — equivalent of 002_citations_complete.ipynb
import express from 'express';
import claude from '../../core/claude.js';

const router = express.Router();

// POST /api/citations/query
// Pass a document + question, Claude returns answer with citations
router.post('/query', async (req, res) => {
  try {
    const { documentText, question, title = 'Document' } = req.body;
    if (!documentText || !question) {
      return res.status(400).json({ error: 'documentText and question are required' });
    }

    const messages = [];
    claude.addUserMessage(messages, [
      {
        type: 'document',
        source: { type: 'text', media_type: 'text/plain', data: documentText },
        title,
        citations: { enabled: true },
      },
      { type: 'text', text: question },
    ]);

    const response = await claude.chat({ messages });

    // Extract text + citation blocks
    const blocks = (response.content || []).filter(b => b.type === 'text');
    const result = blocks.map(b => ({
      text: b.text,
      citations: b.citations || [],
    }));

    res.json({ result, raw: claude.textFromMessage(response) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;

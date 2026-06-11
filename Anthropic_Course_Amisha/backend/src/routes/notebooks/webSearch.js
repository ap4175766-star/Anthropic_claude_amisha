// routes/notebooks/webSearch.js — equivalent of 006_web_search_complete.ipynb
import express from 'express';
import claude from '../../core/claude.js';

const router = express.Router();

// POST /api/web-search/query
router.post('/query', async (req, res) => {
  try {
    const { query, maxUses = 5, allowedDomains = [] } = req.body;

    const webSearchTool = {
      type: 'web_search_20250305',
      name: 'web_search',
      max_uses: maxUses,
      ...(allowedDomains.length > 0 && { allowed_domains: allowedDomains }),
    };

    const messages = [];
    claude.addUserMessage(messages, query);

    const response = await claude.chat({ messages, tools: [webSearchTool] });

    // Extract text and any search result blocks
    const textContent = claude.textFromMessage(response);
    const searchResults = (response.content || [])
      .filter(b => b.type === 'tool_result')
      .map(b => b.content);

    res.json({ response: textContent, searchResults, usage: response.usage });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;

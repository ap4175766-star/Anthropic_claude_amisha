// routes/notebooks/thinking.js — equivalent of 001_thinking_complete.ipynb
import express from 'express';
import claude from '../../core/claude.js';

const router = express.Router();

// POST /api/thinking/chat
// Enables Claude's extended thinking (reasoning) mode
router.post('/chat', async (req, res) => {
  try {
    const { query, thinkingBudget = 1024 } = req.body;

    const messages = [];
    claude.addUserMessage(messages, query);

    // thinking=true is the key param — equivalent of thinking={"type":"enabled","budget_tokens":...}
    const response = await claude.chat({
      messages,
      thinking: true,
      thinkingBudget,
      maxTokens: Math.max(thinkingBudget + 1000, 4000),
    });

    // Separate thinking blocks from text blocks
    const thinkingBlocks = (response.content || [])
      .filter(b => b.type === 'thinking')
      .map(b => b.thinking);

    const redactedBlocks = (response.content || [])
      .filter(b => b.type === 'redacted_thinking')
      .map(() => '[Redacted thinking block]');

    const textBlocks = (response.content || [])
      .filter(b => b.type === 'text')
      .map(b => b.text);

    res.json({
      thinking: thinkingBlocks,
      redacted: redactedBlocks,
      response: textBlocks.join('\n'),
      usage: response.usage,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;

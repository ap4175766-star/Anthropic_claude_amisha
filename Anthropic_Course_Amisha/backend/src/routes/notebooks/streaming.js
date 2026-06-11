// routes/notebooks/streaming.js — equivalent of 003_tool_streaming_completed.ipynb
// SSE streaming of tool calls and text using claude.messages.stream()
import express from 'express';
import claude from '../../core/claude.js';
import { runTools } from '../../tools/toolDefinitions.js';

const router = express.Router();

const saveArticleSchema = {
  name: 'save_article',
  description: 'Saves a scholarly journal article',
  input_schema: {
    type: 'object',
    properties: {
      abstract: { type: 'string', description: 'Abstract of the article. One short sentence max.' },
      meta: {
        type: 'object',
        properties: {
          word_count: { type: 'integer', description: 'Word count' },
          review: { type: 'string', description: 'Eight sentence review of the paper' },
        },
        required: ['word_count', 'review'],
      },
    },
    required: ['abstract', 'meta'],
  },
};

function saveArticle(args) {
  return 'Article saved!';
}

// GET /api/streaming/chat?query=... (SSE endpoint)
// Streams text + tool call events to the client
router.get('/chat', async (req, res) => {
  const query = req.query.query || 'Create and save a fake computer science article';

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    const messages = [{ role: 'user', content: [{ type: 'text', text: query }] }];

    while (true) {
      const stream = claude.stream({ messages, tools: [saveArticleSchema] });
      let currentToolName = null;
      let toolJsonBuffer = '';

      stream.on('text', (text) => send({ type: 'text', text }));

      stream.on('streamEvent', (event) => {
        if (event.type === 'content_block_start' && event.content_block?.type === 'tool_use') {
          currentToolName = event.content_block.name;
          send({ type: 'tool_start', name: currentToolName });
        }
        if (event.type === 'content_block_delta' && event.delta?.type === 'input_json_delta') {
          toolJsonBuffer += event.delta.partial_json || '';
          send({ type: 'tool_json', partial: event.delta.partial_json });
        }
        if (event.type === 'content_block_stop' && currentToolName) {
          send({ type: 'tool_end', name: currentToolName });
          currentToolName = null;
          toolJsonBuffer = '';
        }
      });

      const response = await stream.finalMessage();

      // Convert to proper message format for history
      const contentList = response.content.map(block => {
        if (block.type === 'text') return { type: 'text', text: block.text };
        if (block.type === 'tool_use') return { type: 'tool_use', id: block.id, name: block.name, input: block.input };
        return block;
      });
      messages.push({ role: 'assistant', content: contentList });

      if (response.stop_reason !== 'tool_use') break;

      // Execute tool calls
      const toolResults = response.content
        .filter(b => b.type === 'tool_use')
        .map(b => {
          let result = 'Unknown tool';
          if (b.name === 'save_article') result = saveArticle(b.input);
          send({ type: 'tool_result', name: b.name, result });
          return { type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(result), is_error: false };
        });

      messages.push({ role: 'user', content: toolResults });
    }

    send({ type: 'done' });
    res.end();
  } catch (e) {
    send({ type: 'error', message: e.message });
    res.end();
  }
});

export default router;

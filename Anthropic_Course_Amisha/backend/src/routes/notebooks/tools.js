// routes/notebooks/tools.js — equivalent of 001_tools / 001_tools_007/008/009 notebooks
import express from 'express';
import claude from '../../core/claude.js';
import {
  addDurationToDatetimeSchema, setReminderSchema,
  getCurrentDatetimeSchema, batchToolSchema, runTools,
} from '../../tools/toolDefinitions.js';

const router = express.Router();

// POST /api/tools/chat
// Runs full agentic tool-use loop — equivalent of run_conversation() in notebooks
router.post('/chat', async (req, res) => {
  try {
    const { query, tools: requestedTools = 'all' } = req.body;

    const toolMap = {
      add_duration:    addDurationToDatetimeSchema,
      set_reminder:    setReminderSchema,
      get_datetime:    getCurrentDatetimeSchema,
      batch_tool:      batchToolSchema,
    };

    let tools;
    if (requestedTools === 'all') {
      tools = Object.values(toolMap);
    } else if (Array.isArray(requestedTools)) {
      tools = requestedTools.map(name => toolMap[name]).filter(Boolean);
    } else {
      tools = [toolMap[requestedTools]].filter(Boolean);
    }

    const messages = [];
    claude.addUserMessage(messages, query);

    const steps = [];

    while (true) {
      const response = await claude.chat({ messages, tools });
      claude.addAssistantMessage(messages, response);

      const text = claude.textFromMessage(response);
      if (text) steps.push({ type: 'text', content: text });

      if (response.stop_reason !== 'tool_use') break;

      const toolResults = runTools(response);

      // Log tool calls for the frontend
      response.content
        .filter(b => b.type === 'tool_use')
        .forEach(b => steps.push({ type: 'tool_call', name: b.name, input: b.input }));

      claude.addUserMessage(messages, toolResults);
    }

    res.json({ steps, messages });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/tools/schemas — return all available tool schemas
router.get('/schemas', (req, res) => {
  res.json({
    tools: [
      addDurationToDatetimeSchema,
      setReminderSchema,
      getCurrentDatetimeSchema,
      batchToolSchema,
    ],
  });
});

export default router;

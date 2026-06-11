import express from 'express';
import multer from 'multer';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import claude from '../../core/claude.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });

// Unified Tools
const readFileSchema = {
  name: 'read_file',
  description: 'Reads the contents of a file at the given absolute or relative path.',
  input_schema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'Path to the file to read' }
    },
    required: ['path']
  }
};

const listDirSchema = {
  name: 'list_directory',
  description: 'Lists the contents of a directory at the given path.',
  input_schema: {
    type: 'object',
    properties: {
      path: { type: 'string', description: 'Path to the directory to list' }
    },
    required: ['path']
  }
};

const runTerminalCommandSchema = {
  name: 'run_terminal_command',
  description: 'Executes a shell command in the terminal and returns the output. Use this to search files, install packages, etc.',
  input_schema: {
    type: 'object',
    properties: {
      command: { type: 'string', description: 'The bash/shell command to execute' }
    },
    required: ['command']
  }
};

const unifiedTools = [readFileSchema, listDirSchema, runTerminalCommandSchema];

function executeTool(name, args) {
  try {
    if (name === 'read_file') {
      return fs.readFileSync(args.path, 'utf8');
    }
    if (name === 'list_directory') {
      const files = fs.readdirSync(args.path);
      return files.join('\n');
    }
    if (name === 'run_terminal_command') {
      return execSync(args.command, { encoding: 'utf8', timeout: 15000 });
    }
    return `Unknown tool: ${name}`;
  } catch (err) {
    return `Error: ${err.message}`;
  }
}

// Keep history in memory for demo (in production, use DB or client-side history)
let sessionMessages = [];

// GET /api/unified/chat/reset
router.get('/reset', (req, res) => {
  sessionMessages = [];
  res.json({ success: true });
});

// POST /api/unified/chat
router.post('/chat', upload.single('image'), async (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const send = (data) => res.write(`data: ${JSON.stringify(data)}\n\n`);

  try {
    const { query, thinking = 'false' } = req.body;
    
    // Process input
    const userContent = [];
    if (req.file) {
      const base64Image = req.file.buffer.toString('base64');
      const mediaType = req.file.mimetype || 'image/jpeg';
      userContent.push({
        type: 'image',
        source: { type: 'base64', media_type: mediaType, data: base64Image }
      });
    }
    
    // Slash commands logic (mocked for demo as requested by user plan)
    let finalQuery = query || '';
    if (finalQuery.startsWith('/clear')) {
      sessionMessages = [];
      send({ type: 'text', text: 'Conversation history cleared!' });
      send({ type: 'done' });
      return res.end();
    }
    if (finalQuery.startsWith('/help')) {
      send({ type: 'text', text: 'Available commands: /clear, /help. Also try uploading an image, asking me to think, or asking me to read a local file!' });
      send({ type: 'done' });
      return res.end();
    }
    
    if (!finalQuery && req.file) {
      finalQuery = "Please analyze this image.";
    }

    if (finalQuery) {
      userContent.push({ type: 'text', text: finalQuery });
    }
    
    if (userContent.length > 0) {
      sessionMessages.push({ role: 'user', content: userContent });
    }

    const useThinking = thinking === 'true';

    while (true) {
      const chatConfig = {
        messages: sessionMessages,
        tools: unifiedTools,
      };
      
      if (useThinking) {
        // According to our earlier notebooks, thinking requires max_tokens and a thinking budget
        chatConfig.maxTokens = 8000;
        // In claude.js we passed thinking config if maxTokens > thinking_budget
        chatConfig.thinking = { type: "enabled", budget_tokens: 4000 };
      }

      const stream = claude.stream(chatConfig);
      
      let currentToolName = null;
      let toolJsonBuffer = '';

      let streamError = null;
      stream.on('error', (err) => {
        streamError = err;
      });

      stream.on('text', (text) => send({ type: 'text', text }));
      
      // If we support thinking blocks in claude.js streaming, we would emit them.
      // Assuming claude.js handles text/thinking correctly.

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
        
        // Handle thinking blocks if emitted by claude.js adapter
        if (event.type === 'content_block_start' && event.content_block?.type === 'thinking') {
          send({ type: 'thinking_start' });
        }
        if (event.type === 'content_block_delta' && event.delta?.type === 'thinking_delta') {
          send({ type: 'thinking_delta', thinking: event.delta.thinking });
        }
        if (event.type === 'content_block_stop' && event.content_block?.type === 'thinking') {
          send({ type: 'thinking_end' });
        }
      });

      const response = await stream.finalMessage();

      // Convert to proper message format for history
      const contentList = response.content.map(block => {
        if (block.type === 'text') return { type: 'text', text: block.text };
        if (block.type === 'tool_use') return { type: 'tool_use', id: block.id, name: block.name, input: block.input };
        return block;
      });
      sessionMessages.push({ role: 'assistant', content: contentList });

      if (response.stop_reason !== 'tool_use') break;

      // Execute tool calls
      const toolResults = response.content
        .filter(b => b.type === 'tool_use')
        .map(b => {
          let result = executeTool(b.name, b.input);
          send({ type: 'tool_result', name: b.name, result });
          return { type: 'tool_result', tool_use_id: b.id, content: JSON.stringify(result), is_error: false };
        });

      sessionMessages.push({ role: 'user', content: toolResults });
    }

    send({ type: 'done' });
    res.end();
  } catch (e) {
    console.error('Unified chat error:', e);
    send({ type: 'error', message: e.message });
    res.end();
  }
});

export default router;

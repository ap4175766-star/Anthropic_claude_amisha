// routes/mcpChat.js — equivalent of main.py + core/cli_chat.py for Project 2
// Manages MCP client connections and exposes chat, docs, prompts endpoints
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import MCPClient from '../mcp/mcpClient.js';
import CliChat from '../core/cliChat.js';

const router = express.Router();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Singleton MCP connections
let docClient = null;
let cliChat = null;
let connected = false;

async function ensureConnected() {
  if (connected) return;

  const serverPath = path.resolve(__dirname, '../mcp/mcpServer.js');

  docClient = new MCPClient({ command: 'node', args: [serverPath] });
  await docClient.connect();

  cliChat = new CliChat(docClient, { doc_client: docClient }, null);
  connected = true;
}

// POST /api/mcp/chat — send a message (supports @doc mentions and /commands)
router.post('/chat', async (req, res) => {
  try {
    await ensureConnected();
    const { query, newSession = false } = req.body;
    if (!query) return res.status(400).json({ error: 'query is required' });

    if (newSession) cliChat.resetMessages();

    const response = await cliChat.run(query);
    res.json({ response, history: cliChat.messages });
  } catch (e) {
    console.error('MCP chat error:', e);
    res.status(500).json({ error: e.message });
  }
});

// GET /api/mcp/docs — list all document IDs (equivalent of list_docs_ids)
router.get('/docs', async (req, res) => {
  try {
    await ensureConnected();
    const docs = await cliChat.listDocIds();
    res.json({ docs });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/mcp/docs/:docId — get document content
router.get('/docs/:docId', async (req, res) => {
  try {
    await ensureConnected();
    const content = await cliChat.getDocContent(req.params.docId);
    res.json({ docId: req.params.docId, content });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/mcp/prompts — list available slash commands (equivalent of list_prompts)
router.get('/prompts', async (req, res) => {
  try {
    await ensureConnected();
    const prompts = await cliChat.listPrompts();
    res.json({ prompts });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/mcp/command — run a /command (e.g. /format deposition.md)
router.post('/command', async (req, res) => {
  try {
    await ensureConnected();
    const { command, docId } = req.body;
    if (!command || !docId) return res.status(400).json({ error: 'command and docId required' });

    cliChat.resetMessages();
    const response = await cliChat.run(`/${command} ${docId}`);
    res.json({ response });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/mcp/history — get conversation history
router.get('/history', async (req, res) => {
  try {
    await ensureConnected();
    res.json({ history: cliChat?.messages || [] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/mcp/reset — clear conversation history
router.post('/reset', async (req, res) => {
  if (cliChat) cliChat.resetMessages();
  res.json({ reset: true });
});

export default router;

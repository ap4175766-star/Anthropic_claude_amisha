// routes/notebooks/textEditor.js — equivalent of 005_text_editor_tool.ipynb
import express from 'express';
import claude from '../../core/claude.js';
import TextEditorTool, { runTextEditorTool, textEditorSchema } from '../../tools/textEditorTool.js';

const router = express.Router();

// One editor instance per session (in production, use session IDs)
const editors = new Map();

function getEditor(sessionId = 'default') {
  if (!editors.has(sessionId)) editors.set(sessionId, new TextEditorTool());
  return editors.get(sessionId);
}

// POST /api/text-editor/run — run a conversation with the text editor tool
router.post('/run', async (req, res) => {
  try {
    const { query, sessionId = 'default' } = req.body;
    const editor = getEditor(sessionId);
    const messages = [];
    claude.addUserMessage(messages, query);

    const steps = [];

    while (true) {
      const response = await claude.chat({ messages, tools: [textEditorSchema] });
      claude.addAssistantMessage(messages, response);

      const text = claude.textFromMessage(response);
      if (text) steps.push({ type: 'text', content: text });

      if (response.stop_reason !== 'tool_use') break;

      const toolRequests = response.content.filter(b => b.type === 'tool_use');
      const toolResults = toolRequests.map(req => {
        try {
          const output = runTextEditorTool(editor, req.input);
          steps.push({ type: 'tool_call', command: req.input.command, path: req.input.path, result: output });
          return { type: 'tool_result', tool_use_id: req.id, content: output, is_error: false };
        } catch (e) {
          return { type: 'tool_result', tool_use_id: req.id, content: `Error: ${e.message}`, is_error: true };
        }
      });

      claude.addUserMessage(messages, toolResults);
    }

    res.json({ steps, files: editor.listFiles() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// GET /api/text-editor/files/:sessionId — list all files in editor session
router.get('/files/:sessionId', (req, res) => {
  const editor = getEditor(req.params.sessionId);
  const files = editor.listFiles();
  res.json({ files });
});

// GET /api/text-editor/file — get file content
router.get('/file', (req, res) => {
  const { sessionId = 'default', path: filePath } = req.query;
  const editor = getEditor(sessionId);
  const content = editor.getFile(filePath);
  if (content === null) return res.status(404).json({ error: 'File not found' });
  res.json({ content });
});

export default router;

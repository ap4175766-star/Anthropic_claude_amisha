// routes/documentTools.js — equivalent of Project 3: Document Tools MCP server
// Tools: convert PDF/DOCX to markdown, math operations
import express from 'express';
import multer from 'multer';
import { binaryDocumentToMarkdown } from '../utils/documentConverter.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

// POST /api/documents/convert — equivalent of binary_document_to_markdown() in tools/document.py
router.post('/convert', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const ext = req.file.originalname.split('.').pop().toLowerCase();
    if (!['pdf', 'docx'].includes(ext)) {
      return res.status(400).json({ error: 'Only PDF and DOCX supported' });
    }

    const markdown = await binaryDocumentToMarkdown(req.file.buffer, ext);
    res.json({ markdown, filename: req.file.originalname, fileType: ext, charCount: markdown.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/documents/math/add — equivalent of add() in tools/math.py
router.post('/math/add', (req, res) => {
  try {
    const { a, b } = req.body;
    if (a === undefined || b === undefined) return res.status(400).json({ error: 'a and b are required' });
    const numA = parseFloat(a), numB = parseFloat(b);
    if (isNaN(numA) || isNaN(numB)) return res.status(400).json({ error: 'a and b must be numbers' });
    res.json({ result: numA + numB, a: numA, b: numB });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;

// routes/notebooks/codeExecution.js — equivalent of 005_code_execution.ipynb
import express from 'express';
import multer from 'multer';
import dotenv from 'dotenv';
import claudeService from '../../core/claude.js';
dotenv.config();

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

// POST /api/code-exec/analyze
router.post('/analyze', upload.single('file'), async (req, res) => {
  try {
    const { prompt = 'Run a detailed analysis to determine major drivers of churn. Include at least one plot.' } = req.body;
    
    let dataContext = '';
    if (req.file) {
      const isText = req.file.mimetype.startsWith('text/') || ['csv', 'txt', 'json'].includes(req.file.originalname.split('.').pop().toLowerCase());
      if (isText) {
        const fileContent = req.file.buffer.toString('utf8');
        dataContext = `Below is the dataset content of "${req.file.originalname}":\n\n\`\`\`csv\n${fileContent}\n\`\`\`\n\n`;
      } else {
        dataContext = `Attached is a file of type: ${req.file.mimetype}. Provide analysis logic.\n\n`;
      }
    }

    const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();

    if (provider === 'ollama') {
      // For local Ollama, we don't have native secure execution sandbox.
      // We will just prompt the model to write the python code.
      const fullPrompt = `${dataContext}${prompt}\n\nPlease write the complete Python code to perform this analysis. Wrap the code in \`\`\`python ... \`\`\` blocks.`;
      
      const response = await claudeService.chat({
        messages: [{ role: 'user', content: fullPrompt }],
        maxTokens: 4000
      });
      
      let responseText = claudeService.textFromMessage(response);
      
      // Attempt to extract python code to show it as "executableCode"
      let pythonCode = '';
      const codeMatch = responseText.match(/\`\`\`python\n([\s\S]*?)\`\`\`/);
      if (codeMatch) {
        pythonCode = codeMatch[1];
        responseText = responseText.replace(codeMatch[0], '').trim();
        responseText += `\n\n### 🐍 Python Code Generated (Local)\n\`\`\`python\n${pythonCode}\n\`\`\`\n`;
        responseText += `\n\n### 📟 Execution Output\n\`\`\`\n(Note: Native code execution is unavailable for local Ollama. To run this code, please execute it locally or switch to Gemini in the .env file)\n\`\`\`\n`;
      }

      return res.json({
        response: responseText,
        generatedFiles: [],
        inlineImages: [],
        usage: response.usage
      });
    }

    // --- Gemini Flow (Native Code Execution) ---
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'GEMINI_API_KEY is not defined in the backend environment.' });
    }

    const targetModel = process.env.CLAUDE_MODEL || 'gemini-2.0-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent`;

    const payload = {
      contents: [
        {
          role: 'user',
          parts: [
            { text: `${dataContext}${prompt}\n\nUse your python code execution environment to inspect the data, compile metrics, and generate results.` }
          ]
        }
      ],
      // Activate code execution tool in Gemini API
      tools: [
        {
          codeExecution: {}
        }
      ]
    };

    let apiRes;
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        apiRes = await fetch(url, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify(payload)
        });

        if (apiRes.ok) break;

        const isTemporary = apiRes.status === 503 || apiRes.status === 429;
        if (!isTemporary) {
          const errText = await apiRes.text();
          return res.status(500).json({ error: `Gemini Code Execution API failed (${apiRes.status}): ${errText}` });
        }
      } catch (err) {
        if (attempts === maxAttempts - 1) return res.status(500).json({ error: err.message });
      }

      attempts++;
      if (attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
      }
    }

    if (!apiRes || !apiRes.ok) {
      const errText = apiRes ? await apiRes.text() : 'Fetch request failed';
      return res.status(500).json({ error: `Gemini Code Execution API failed (${apiRes ? apiRes.status : 'FetchError'}): ${errText}` });
    }

    const data = await apiRes.json();
    const candidate = data.candidates?.[0];
    if (!candidate) {
      return res.status(500).json({ error: 'No output generated from Gemini code execution.' });
    }

    const parts = candidate.content?.parts || [];
    let responseText = '';
    const inlineImages = [];

    parts.forEach(part => {
      if (part.text) {
        responseText += part.text;
      }
      if (part.executableCode) {
        responseText += `\n\n### 🐍 Python Code Executed\n\`\`\`python\n${part.executableCode.code}\n\`\`\`\n`;
      }
      if (part.codeExecutionResult) {
        responseText += `\n\n### 📟 Execution Output\n\`\`\`\n${part.codeExecutionResult.output}\n\`\`\`\n`;
      }
      if (part.inlineData) {
        // Capture generated charts/plots returned as base64 images
        inlineImages.push({
          mimeType: part.inlineData.mimeType,
          data: part.inlineData.data
        });
      }
    });

    res.json({
      response: responseText,
      generatedFiles: inlineImages.map((img, i) => `image_${i}_gen.png`), // return file list
      inlineImages, // pass raw image payloads to the client for rendering
      usage: {
        input_tokens: data.usageMetadata?.promptTokenCount || 0,
        output_tokens: data.usageMetadata?.candidatesTokenCount || 0
      }
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;

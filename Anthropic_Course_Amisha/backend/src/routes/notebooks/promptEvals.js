// routes/notebooks/promptEvals.js — equivalent of 001_prompt_evals.ipynb
import express from 'express';
import claude from '../../core/claude.js';

const router = express.Router();

// POST /api/prompt-evals/generate-dataset
// Generate evaluation dataset for testing prompts (AWS tasks)
router.post('/generate-dataset', async (req, res) => {
  try {
    const { count = 3, domain = 'AWS' } = req.body;

    const prompt = `Generate an evaluation dataset for prompt evaluation. The dataset will be used to evaluate prompts
that generate Python, JSON, or Regex specifically for ${domain}-related tasks. Generate an array of JSON objects,
each representing a task that requires Python, JSON, or a Regex to complete.

Example output:
[
    { "task": "Description of task" },
    ...additional
]

* Focus on tasks that can be solved by writing a single Python function, a single JSON object, or a regular expression.
* Focus on tasks that do not require writing much code.
* Return ONLY the JSON array, no markdown, no explanation.

Please generate ${count} objects.`;

    const messages = [];
    claude.addUserMessage(messages, prompt);
    const response = await claude.chat({ messages, maxTokens: 1000 });
    const text = claude.textFromMessage(response);

    let dataset;
    try {
      const clean = text.replace(/```json|```/g, '').trim();
      dataset = JSON.parse(clean);
    } catch {
      dataset = text;
    }

    res.json({ dataset });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// POST /api/prompt-evals/evaluate
// Run a prompt against all tasks and score results
router.post('/evaluate', async (req, res) => {
  try {
    const { systemPrompt, tasks } = req.body;
    if (!systemPrompt || !tasks?.length) {
      return res.status(400).json({ error: 'systemPrompt and tasks[] are required' });
    }

    const results = [];
    for (const task of tasks) {
      const messages = [];
      claude.addUserMessage(messages, task.task);
      const response = await claude.chat({ messages, system: systemPrompt });
      results.push({
        task: task.task,
        response: claude.textFromMessage(response),
        tokens: response.usage,
      });
    }

    res.json({ results });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;

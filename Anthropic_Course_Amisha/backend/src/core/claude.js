// core/claude.js — Multi-provider LLM adapter (Gemini + Ollama)
import dotenv from 'dotenv';
import { EventEmitter } from 'events';
dotenv.config();

const LLM_PROVIDER = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();

// ─── Shared Utilities ────────────────────────────────────────────────

// Standard uppercase mappings for Gemini parameters
function mapSchemaToGemini(schema) {
  if (!schema) return schema;
  const mapped = { ...schema };
  if (typeof mapped.type === 'string') {
    mapped.type = mapped.type.toUpperCase();
  }
  if (mapped.properties) {
    const newProps = {};
    for (const [k, v] of Object.entries(mapped.properties)) {
      newProps[k] = mapSchemaToGemini(v);
    }
    mapped.properties = newProps;
  }
  if (mapped.items) {
    mapped.items = mapSchemaToGemini(mapped.items);
  }
  return mapped;
}

// ─── Gemini Stream ───────────────────────────────────────────────────

class GeminiStream extends EventEmitter {
  constructor(responsePromise) {
    super();
    this.responsePromise = responsePromise;
    this.textBuffer = '';
    this.toolName = null;
    this.toolArgs = {};
    this.done = false;
    this.finalMsg = null;
  }

  async start(reader) {
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep last incomplete line

        for (const line of lines) {
          const cleanLine = line.trim();
          if (!cleanLine || !cleanLine.startsWith('data:')) continue;

          const jsonStr = cleanLine.substring(5).trim();
          if (jsonStr === '[DONE]') continue;

          try {
            const parsed = JSON.parse(jsonStr);
            const candidate = parsed.candidates?.[0];
            if (!candidate) continue;

            const part = candidate.content?.parts?.[0];
            if (!part) continue;

            // Handle Text
            if (part.text) {
              const text = part.text;
              this.textBuffer += text;
              this.emit('text', text);
            }

            // Handle Tool Call
            if (part.functionCall) {
              const fCall = part.functionCall;
              this.toolName = fCall.name;
              this.toolArgs = fCall.args || {};

              // Emit Claude-style events
              this.emit('streamEvent', {
                type: 'content_block_start',
                content_block: { type: 'tool_use', name: this.toolName }
              });

              // Emit partial JSON data
              const partialJson = JSON.stringify(this.toolArgs);
              this.emit('streamEvent', {
                type: 'content_block_delta',
                delta: { type: 'input_json_delta', partial_json: partialJson }
              });

              this.emit('streamEvent', { type: 'content_block_stop' });
            }
          } catch (e) {
            // Ignore parse errors on partial lines
          }
        }
      }

      // Prepare final message shape
      const content = [];
      if (this.textBuffer) {
        content.push({ type: 'text', text: this.textBuffer });
      }
      if (this.toolName) {
        content.push({
          type: 'tool_use',
          id: `${this.toolName}_${Date.now()}`,
          name: this.toolName,
          input: this.toolArgs
        });
      }

      this.finalMsg = {
        content,
        stop_reason: this.toolName ? 'tool_use' : 'end_turn',
        usage: { input_tokens: 100, output_tokens: 100 } // mock usage values
      };
      this.done = true;
      this.emit('done');
    } catch (err) {
      this.emit('error', err);
    }
  }

  async finalMessage() {
    if (this.done) return this.finalMsg;
    return new Promise((resolve, reject) => {
      this.once('done', () => resolve(this.finalMsg));
      this.once('error', (err) => reject(err));
    });
  }
}

// ─── Ollama Stream (OpenAI-compatible SSE) ───────────────────────────

class OllamaStream extends EventEmitter {
  constructor() {
    super();
    this.textBuffer = '';
    this.toolCalls = [];
    this.done = false;
    this.finalMsg = null;
  }

  async start(reader) {
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop();

        for (const line of lines) {
          const cleanLine = line.trim();
          if (!cleanLine || !cleanLine.startsWith('data:')) continue;

          const jsonStr = cleanLine.substring(5).trim();
          if (jsonStr === '[DONE]') continue;

          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta;
            if (!delta) continue;

            // Handle text content
            if (delta.content) {
              this.textBuffer += delta.content;
              this.emit('text', delta.content);
            }

            // Handle tool calls
            if (delta.tool_calls) {
              for (const tc of delta.tool_calls) {
                const idx = tc.index ?? 0;
                if (!this.toolCalls[idx]) {
                  this.toolCalls[idx] = {
                    id: tc.id || `tool_${Date.now()}_${idx}`,
                    name: '',
                    arguments: ''
                  };
                }
                if (tc.function?.name) {
                  this.toolCalls[idx].name = tc.function.name;
                }
                if (tc.function?.arguments) {
                  this.toolCalls[idx].arguments += tc.function.arguments;
                }
              }
            }
          } catch (e) {
            // Ignore partial parse errors
          }
        }
      }

      // Emit tool call events for any accumulated tool calls
      for (const tc of this.toolCalls) {
        if (tc.name) {
          this.emit('streamEvent', {
            type: 'content_block_start',
            content_block: { type: 'tool_use', name: tc.name }
          });
          this.emit('streamEvent', {
            type: 'content_block_delta',
            delta: { type: 'input_json_delta', partial_json: tc.arguments }
          });
          this.emit('streamEvent', { type: 'content_block_stop' });
        }
      }

      // Build final message
      const content = [];
      if (this.textBuffer) {
        content.push({ type: 'text', text: this.textBuffer });
      }
      for (const tc of this.toolCalls) {
        if (tc.name) {
          let args = {};
          try { args = JSON.parse(tc.arguments); } catch { args = {}; }
          content.push({
            type: 'tool_use',
            id: tc.id,
            name: tc.name,
            input: args
          });
        }
      }

      const hasTool = content.some(c => c.type === 'tool_use');
      this.finalMsg = {
        content,
        stop_reason: hasTool ? 'tool_use' : 'end_turn',
        usage: { input_tokens: 0, output_tokens: 0 }
      };
      this.done = true;
      this.emit('done');
    } catch (err) {
      this.emit('error', err);
    }
  }

  async finalMessage() {
    if (this.done) return this.finalMsg;
    return new Promise((resolve, reject) => {
      this.once('done', () => resolve(this.finalMsg));
      this.once('error', (err) => reject(err));
    });
  }
}

// ─── Claude Service (Multi-Provider) ────────────────────────────────

class ClaudeService {
  constructor(model = process.env.CLAUDE_MODEL || 'gemini-2.0-flash') {
    this.model = model;
    this.provider = LLM_PROVIDER;
    this.ollamaHost = process.env.OLLAMA_HOST || 'http://localhost:11434';
    this.ollamaModel = process.env.OLLAMA_MODEL || 'gemma2';
  }

  addUserMessage(messages, content) {
    messages.push({ role: 'user', content });
    return messages;
  }

  addAssistantMessage(messages, message) {
    const content = message?.content ?? message;
    messages.push({ role: 'assistant', content });
    return messages;
  }

  textFromMessage(message) {
    if (!message?.content) return '';
    if (typeof message.content === 'string') return message.content;
    return message.content
      .filter(b => b.type === 'text')
      .map(b => b.text)
      .join('\n');
  }

  // ─── Gemini Message Mapping ──────────────────────────────────────

  mapMessagesToGemini(messages) {
    return messages.map(m => {
      const role = m.role === 'assistant' ? 'model' : 'user';

      if (typeof m.content === 'string') {
        return {
          role,
          parts: [{ text: m.content }]
        };
      }

      if (Array.isArray(m.content)) {
        const parts = m.content.map(block => {
          if (block.type === 'text') {
            return { text: block.text };
          }
          if (block.type === 'image') {
            return {
              inlineData: {
                mimeType: block.source.media_type,
                data: block.source.data
              }
            };
          }
          if (block.type === 'document') {
            return { text: block.source.data };
          }
          if (block.type === 'tool_use') {
            return {
              functionCall: {
                name: block.name,
                args: block.input
              }
            };
          }
          if (block.type === 'tool_result') {
            let outputObj;
            try {
              outputObj = JSON.parse(block.content);
            } catch {
              outputObj = block.content;
            }
            return {
              functionResponse: {
                name: block.name || 'unknown_tool',
                response: { output: outputObj }
              }
            };
          }
          return { text: JSON.stringify(block) };
        });

        return { role, parts };
      }

      return { role, parts: [{ text: JSON.stringify(m.content) }] };
    });
  }

  // ─── Ollama (OpenAI-compatible) Message Mapping ──────────────────

  mapMessagesToOllama(messages) {
    const result = [];

    for (const m of messages) {
      if (typeof m.content === 'string') {
        result.push({ role: m.role, content: m.content });
        continue;
      }

      if (Array.isArray(m.content)) {
        // Check if this message contains tool_use blocks (assistant response with tool calls)
        const toolUseBlocks = m.content.filter(b => b.type === 'tool_use');
        const textBlocks = m.content.filter(b => b.type === 'text');
        const toolResultBlocks = m.content.filter(b => b.type === 'tool_result');

        if (toolUseBlocks.length > 0 && m.role === 'assistant') {
          // Assistant message with tool calls -> OpenAI tool_calls format
          result.push({
            role: 'assistant',
            content: textBlocks.map(b => b.text).join('\n') || null,
            tool_calls: toolUseBlocks.map(b => ({
              id: b.id || `call_${b.name}_${Date.now()}`,
              type: 'function',
              function: {
                name: b.name,
                arguments: JSON.stringify(b.input || {})
              }
            }))
          });
        } else if (toolResultBlocks.length > 0) {
          // Tool result messages -> OpenAI "tool" role
          for (const block of toolResultBlocks) {
            result.push({
              role: 'tool',
              tool_call_id: block.tool_use_id || block.id || 'unknown',
              content: typeof block.content === 'string'
                ? block.content
                : JSON.stringify(block.content)
            });
          }
        } else {
          // Regular text blocks + images
          const text = textBlocks.map(b => b.text).join('\n');
          const imageBlocks = m.content.filter(b => b.type === 'image');
          
          const msg = { role: m.role, content: text || '' };
          if (imageBlocks.length > 0) {
            msg.images = imageBlocks.map(b => b.source.data);
          }
          
          if (msg.content || msg.images?.length > 0) {
            result.push(msg);
          }
        }
      }
    }

    return result;
  }

  mapToolsToOllama(tools) {
    if (!tools || !Array.isArray(tools) || tools.length === 0) return undefined;
    return tools.map(t => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description || '',
        parameters: t.input_schema || t.parameters || { type: 'object', properties: {} }
      }
    }));
  }

  // ─── Chat (Non-streaming) ────────────────────────────────────────

  async chat({
    messages,
    system = null,
    temperature = 1.0,
    stopSequences = [],
    tools = null,
    thinking = false,
    thinkingBudget = 1024,
    maxTokens = 4000,
  }) {
    if (this.provider === 'ollama') {
      return this._chatOllama({ messages, system, temperature, tools, maxTokens });
    }
    return this._chatGemini({ messages, system, temperature, stopSequences, tools, thinking, thinkingBudget, maxTokens });
  }

  // ─── Gemini Chat ─────────────────────────────────────────────────

  async _chatGemini({ messages, system, temperature, stopSequences, tools, thinking, thinkingBudget, maxTokens }) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not defined in the backend environment.');
    }

    const targetModel = this.model;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${targetModel}:generateContent`;

    const geminiMessages = this.mapMessagesToGemini(messages);

    const payload = {
      contents: geminiMessages,
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        ...(stopSequences.length > 0 && { stopSequences }),
        ...(thinking && {
          thinkingConfig: {
            thinkingBudget: thinkingBudget
          }
        })
      }
    };

    if (system) {
      payload.systemInstruction = {
        parts: [{ text: typeof system === 'string' ? system : JSON.stringify(system) }]
      };
    }

    if (tools && Array.isArray(tools)) {
      payload.tools = [{
        functionDeclarations: tools.map(t => ({
          name: t.name,
          description: t.description,
          parameters: mapSchemaToGemini(t.input_schema || t.parameters)
        }))
      }];
    }

    let res;
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify(payload)
        });

        if (res.ok) break;

        const isTemporary = res.status === 503 || res.status === 429;
        if (!isTemporary) {
          const errText = await res.text();
          throw new Error(`Gemini API error (${res.status}): ${errText}`);
        }
      } catch (err) {
        if (attempts === maxAttempts - 1) throw err;
      }

      attempts++;
      if (attempts < maxAttempts) {
        // Wait 1s, then 2s before retrying
        await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
      }
    }

    if (!res || !res.ok) {
      const errText = res ? await res.text() : 'Fetch request failed';
      throw new Error(`Gemini API error (${res ? res.status : 'FetchError'}): ${errText}`);
    }

    const data = await res.json();
    const candidate = data.candidates?.[0];
    if (!candidate) {
      throw new Error('No candidate responses returned from Gemini API.');
    }

    const parts = candidate.content?.parts || [];
    const content = [];
    const thinkingBlocks = [];

    parts.forEach(part => {
      if (part.thought) {
        thinkingBlocks.push(part.text);
      } else if (part.functionCall) {
        content.push({
          type: 'tool_use',
          id: `${part.functionCall.name}_${Date.now()}`,
          name: part.functionCall.name,
          input: part.functionCall.args
        });
      } else if (part.text) {
        content.push({ type: 'text', text: part.text });
      }
    });

    // If thinking model is used and thoughts are extracted, prepend them as a text/thinking block
    if (thinkingBlocks.length > 0) {
      content.unshift(...thinkingBlocks.map(t => ({ type: 'thinking', thinking: t })));
    }

    const hasTool = content.some(c => c.type === 'tool_use');

    return {
      content,
      stop_reason: hasTool ? 'tool_use' : 'end_turn',
      usage: {
        input_tokens: data.usageMetadata?.promptTokenCount || 0,
        output_tokens: data.usageMetadata?.candidatesTokenCount || 0,
        reasoning_tokens: thinkingBlocks.join('').length // mock reasoning tokens from length
      }
    };
  }

  // ─── Ollama Chat ─────────────────────────────────────────────────

  async _chatOllama({ messages, system, temperature, tools, maxTokens }) {
    const url = `${this.ollamaHost}/v1/chat/completions`;

    const ollamaMessages = [];

    // Prepend system message if provided
    if (system) {
      ollamaMessages.push({
        role: 'system',
        content: typeof system === 'string' ? system : JSON.stringify(system)
      });
    }

    ollamaMessages.push(...this.mapMessagesToOllama(messages));

    const payload = {
      model: this.ollamaModel,
      messages: ollamaMessages,
      temperature,
      max_tokens: maxTokens,
      stream: false
    };

    const ollamaTools = this.mapToolsToOllama(tools);
    if (ollamaTools) {
      payload.tools = ollamaTools;
    }

    let res;
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (res.ok) break;

        // Retry on server errors
        if (res.status >= 500) {
          attempts++;
          if (attempts < maxAttempts) {
            await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
            continue;
          }
        }

        const errText = await res.text();
        throw new Error(`Ollama API error (${res.status}): ${errText}`);
      } catch (err) {
        if (err.message.includes('Ollama API error')) throw err;
        // Connection refused → Ollama is not running
        if (err.cause?.code === 'ECONNREFUSED' || err.message.includes('ECONNREFUSED') || err.message.includes('fetch failed')) {
          throw new Error(
            `Cannot connect to Ollama at ${this.ollamaHost}. ` +
            `Make sure Ollama is running (ollama serve) and a model is pulled (ollama pull ${this.ollamaModel}).`
          );
        }
        if (attempts === maxAttempts - 1) throw err;
        attempts++;
        await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
      }
    }

    if (!res || !res.ok) {
      const errText = res ? await res.text() : 'Fetch request failed';
      throw new Error(`Ollama API error (${res ? res.status : 'FetchError'}): ${errText}`);
    }

    const data = await res.json();
    const choice = data.choices?.[0];
    if (!choice) {
      throw new Error('No response returned from Ollama.');
    }

    const content = [];
    const msg = choice.message;

    if (msg.content) {
      content.push({ type: 'text', text: msg.content });
    }

    if (msg.tool_calls && msg.tool_calls.length > 0) {
      for (const tc of msg.tool_calls) {
        let args = {};
        try { args = JSON.parse(tc.function.arguments); } catch { args = {}; }
        content.push({
          type: 'tool_use',
          id: tc.id || `${tc.function.name}_${Date.now()}`,
          name: tc.function.name,
          input: args
        });
      }
    }

    const hasTool = content.some(c => c.type === 'tool_use');

    return {
      content,
      stop_reason: hasTool ? 'tool_use' : 'end_turn',
      usage: {
        input_tokens: data.usage?.prompt_tokens || 0,
        output_tokens: data.usage?.completion_tokens || 0,
        reasoning_tokens: 0
      }
    };
  }

  // ─── Streaming ───────────────────────────────────────────────────

  stream({ messages, system = null, tools = null, temperature = 1.0 }) {
    if (this.provider === 'ollama') {
      return this._streamOllama({ messages, system, tools, temperature });
    }
    return this._streamGemini({ messages, system, tools, temperature });
  }

  // ─── Gemini Stream ───────────────────────────────────────────────

  _streamGemini({ messages, system, tools, temperature }) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not defined in the backend environment.');
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:streamGenerateContent?alt=sse`;

    const geminiMessages = this.mapMessagesToGemini(messages);

    const payload = {
      contents: geminiMessages,
      generationConfig: {
        temperature,
        maxOutputTokens: 2000
      }
    };

    if (system) {
      payload.systemInstruction = {
        parts: [{ text: typeof system === 'string' ? system : JSON.stringify(system) }]
      };
    }

    if (tools && Array.isArray(tools)) {
      payload.tools = [{
        functionDeclarations: tools.map(t => ({
          name: t.name,
          description: t.description,
          parameters: mapSchemaToGemini(t.input_schema || t.parameters)
        }))
      }];
    }

    const streamObj = new GeminiStream(
      fetch(url, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify(payload)
      }).then(res => {
        if (!res.ok) throw new Error(`Streaming failed: ${res.statusText}`);
        const reader = res.body.getReader();
        streamObj.start(reader);
        return res;
      })
    );

    return streamObj;
  }

  // ─── Ollama Stream ──────────────────────────────────────────────

  _streamOllama({ messages, system, tools, temperature }) {
    const url = `${this.ollamaHost}/v1/chat/completions`;

    const ollamaMessages = [];
    if (system) {
      ollamaMessages.push({
        role: 'system',
        content: typeof system === 'string' ? system : JSON.stringify(system)
      });
    }
    ollamaMessages.push(...this.mapMessagesToOllama(messages));

    const payload = {
      model: this.ollamaModel,
      messages: ollamaMessages,
      temperature,
      stream: true
    };

    const ollamaTools = this.mapToolsToOllama(tools);
    if (ollamaTools) {
      payload.tools = ollamaTools;
    }

    const streamObj = new OllamaStream();

    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(res => {
      if (!res.ok) {
        res.text().then(errText => {
          streamObj.emit('error', new Error(`Ollama streaming failed (${res.status}): ${errText}`));
        });
        return;
      }
      const reader = res.body.getReader();
      streamObj.start(reader);
    }).catch(err => {
      if (err.cause?.code === 'ECONNREFUSED' || err.message.includes('ECONNREFUSED') || err.message.includes('fetch failed')) {
        streamObj.emit('error', new Error(
          `Cannot connect to Ollama at ${this.ollamaHost}. ` +
          `Make sure Ollama is running (ollama serve) and a model is pulled (ollama pull ${this.ollamaModel}).`
        ));
      } else {
        streamObj.emit('error', err);
      }
    });

    return streamObj;
  }
}

export default new ClaudeService();

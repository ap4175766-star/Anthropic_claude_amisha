// core/cliChat.js — equivalent of core/cli_chat.py
// Extends Chat with: @doc mentions, /command prompts, MCP resource reading
import Chat from './chat.js';
import claude from './claude.js';

class CliChat extends Chat {
  constructor(docClient, clients, claudeService) {
    super(clients);
    this.docClient = docClient;
  }

  async listPrompts() {
    return await this.docClient.listPrompts();
  }

  async listDocIds() {
    return await this.docClient.readResource('docs://documents');
  }

  async getDocContent(docId) {
    return await this.docClient.readResource(`docs://documents/${docId}`);
  }

  async getPrompt(command, docId) {
    return await this.docClient.getPrompt(command, { doc_id: docId });
  }

  // Scans query for @filename mentions and injects their content as XML context
  async _extractResources(query) {
    const mentions = query.split(/\s+/)
      .filter(w => w.startsWith('@'))
      .map(w => w.slice(1));

    const docIds = await this.listDocIds();
    const mentionedDocs = [];

    for (const docId of docIds) {
      if (mentions.includes(docId)) {
        const content = await this.getDocContent(docId);
        mentionedDocs.push({ docId, content });
      }
    }

    return mentionedDocs
      .map(({ docId, content }) => `\n<document id="${docId}">\n${content}\n</document>\n`)
      .join('');
  }

  // Handles /command doc_id syntax
  async _processCommand(query) {
    if (!query.startsWith('/')) return false;
    const words = query.split(/\s+/);
    const command = words[0].replace('/', '');
    const docId = words[1];
    const messages = await this.docClient.getPrompt(command, { doc_id: docId });
    // Convert MCP prompt messages to Anthropic message params
    const converted = messages.map(m => ({
      role: m.role === 'user' ? 'user' : 'assistant',
      content: typeof m.content === 'string' ? m.content : m.content?.text ?? '',
    }));
    this.messages.push(...converted);
    return true;
  }

  async _processQuery(query) {
    if (await this._processCommand(query)) return;

    const addedResources = await this._extractResources(query);

    const prompt = `The user has a question:
<query>
${query}
</query>

The following context may be useful in answering their question:
<context>
${addedResources}
</context>

Note: "@filename" references are just how the user mentions documents. If the document content is already included above, you don't need to use a tool to read it.
Answer the user's question directly and concisely. Do not mention or reference the provided context.`;

    this.messages.push({ role: 'user', content: prompt });
  }
}

export default CliChat;

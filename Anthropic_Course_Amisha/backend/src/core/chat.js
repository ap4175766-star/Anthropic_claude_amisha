// core/chat.js — equivalent of core/chat.py
// Runs the agentic loop: Claude → tool_use → execute tools → repeat until end_turn
import claude from './claude.js';
import ToolManager from '../mcp/toolManager.js';

class Chat {
  constructor(clients = {}) {
    this.clients = clients;
    this.messages = [];
  }

  resetMessages() { this.messages = []; }

  async _processQuery(query) {
    claude.addUserMessage(this.messages, query);
  }

  async run(query, onEvent = null) {
    await this._processQuery(query);
    let finalText = '';

    while (true) {
      const tools = await ToolManager.getAllTools(this.clients);
      const response = await claude.chat({ messages: this.messages, tools });
      claude.addAssistantMessage(this.messages, response);

      if (response.stop_reason === 'tool_use') {
        const textSoFar = claude.textFromMessage(response);
        if (textSoFar && onEvent) onEvent({ type: 'text', text: textSoFar });

        // Execute all tool calls in this response
        const toolResults = await ToolManager.executeToolRequests(
          this.clients, response,
          onEvent ? (e) => onEvent({ type: 'tool_call', ...e }) : null
        );
        claude.addUserMessage(this.messages, toolResults);
      } else {
        finalText = claude.textFromMessage(response);
        break;
      }
    }
    return finalText;
  }
}

export default Chat;

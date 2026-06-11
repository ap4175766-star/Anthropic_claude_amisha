// mcp/toolManager.js — equivalent of core/tools.py (ToolManager class)
class ToolManager {
  // Equivalent of get_all_tools() — collects tools from all connected MCP clients
  static async getAllTools(clients) {
    const tools = [];
    for (const client of Object.values(clients)) {
      const clientTools = await client.listTools();
      for (const t of clientTools) {
        tools.push({
          name: t.name,
          description: t.description,
          input_schema: t.inputSchema,
        });
      }
    }
    return tools;
  }

  // Find which client owns a given tool name
  static async _findClientWithTool(clients, toolName) {
    for (const client of Object.values(clients)) {
      const tools = await client.listTools();
      if (tools.find(t => t.name === toolName)) return client;
    }
    return null;
  }

  // Build a tool_result block — equivalent of _build_tool_result_part()
  static _buildToolResult(toolUseId, text, isError = false) {
    return {
      type: 'tool_result',
      tool_use_id: toolUseId,
      content: text,
      is_error: isError,
    };
  }

  // Equivalent of execute_tool_requests()
  static async executeToolRequests(clients, message, onToolCall = null) {
    const toolRequests = message.content.filter(b => b.type === 'tool_use');
    const results = [];

    for (const req of toolRequests) {
      const { id: toolUseId, name: toolName, input: toolInput } = req;

      if (onToolCall) onToolCall({ name: toolName, input: toolInput });

      const client = await this._findClientWithTool(clients, toolName);
      if (!client) {
        results.push(this._buildToolResult(toolUseId, 'Tool not found', true));
        continue;
      }

      try {
        const output = await client.callTool(toolName, toolInput);
        const textContent = (output?.content ?? [])
          .filter(item => item.type === 'text')
          .map(item => item.text)
          .join('\n');
        results.push(this._buildToolResult(toolUseId, textContent, output?.isError ?? false));
      } catch (e) {
        results.push(this._buildToolResult(toolUseId, `Error: ${e.message}`, true));
      }
    }

    return results;
  }
}

export default ToolManager;

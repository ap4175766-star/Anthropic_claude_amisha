// mcp/mcpClient.js — equivalent of mcp_client.py
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

class MCPClient {
  constructor({ command, args = [], env = {} }) {
    this.command = command;
    this.args = args;
    this.env = env;
    this._client = null;
  }

  async connect() {
    this._transport = new StdioClientTransport({
      command: this.command,
      args: this.args,
      env: { ...process.env, ...this.env },
    });
    this._client = new Client(
      { name: 'mern-mcp-client', version: '1.0.0' },
      { capabilities: {} }
    );
    await this._client.connect(this._transport);
  }

  // Equivalent of list_tools()
  async listTools() {
    const result = await this._client.listTools();
    return result.tools;
  }

  // Equivalent of call_tool()
  async callTool(name, input) {
    return await this._client.callTool({ name, arguments: input });
  }

  // Equivalent of list_prompts()
  async listPrompts() {
    const result = await this._client.listPrompts();
    return result.prompts;
  }

  // Equivalent of get_prompt()
  async getPrompt(name, args) {
    const result = await this._client.getPrompt({ name, arguments: args });
    return result.messages;
  }

  // Equivalent of read_resource()
  async readResource(uri) {
    const result = await this._client.readResource({ uri });
    const resource = result.contents[0];
    if (resource?.mimeType === 'application/json') {
      return JSON.parse(resource.text);
    }
    return resource?.text ?? null;
  }

  async disconnect() {
    await this._client?.close();
  }
}

export default MCPClient;

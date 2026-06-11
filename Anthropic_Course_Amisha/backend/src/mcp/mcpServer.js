// mcp/mcpServer.js — equivalent of mcp_server.py
// Run standalone: node src/mcp/mcpServer.js
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListToolsRequestSchema, CallToolRequestSchema,
  ListResourcesRequestSchema, ReadResourceRequestSchema,
  ListPromptsRequestSchema, GetPromptRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

// In-memory document store — equivalent of docs = {} dict in mcp_server.py
const docs = {
  'deposition.md':   'This deposition covers the testimony of Angela Smith, P.E.',
  'report.pdf':      'The report details the state of a 20m condenser tower.',
  'financials.docx': 'These financials outline the project\'s budget and expenditures.',
  'outlook.pdf':     'This document presents the projected future performance of the system.',
  'plan.md':         'The plan outlines the steps for the project\'s implementation.',
  'spec.txt':        'These specifications define the technical requirements for the equipment.',
};

const server = new Server(
  { name: 'DocumentMCP', version: '1.0.0' },
  { capabilities: { tools: {}, resources: {}, prompts: {} } }
);

// ── TOOLS ─────────────────────────────────────────────────────────────────────
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'read_doc_contents',
      description: 'Read the contents of a document and return it as a string.',
      inputSchema: {
        type: 'object',
        properties: { doc_id: { type: 'string', description: 'Id of the document to read' } },
        required: ['doc_id'],
      },
    },
    {
      name: 'edit_document',
      description: 'Edit a document by replacing a string in the document content with a new string.',
      inputSchema: {
        type: 'object',
        properties: {
          doc_id:  { type: 'string', description: 'Id of the document to edit' },
          old_str: { type: 'string', description: 'The exact text to replace' },
          new_str: { type: 'string', description: 'The new text to insert' },
        },
        required: ['doc_id', 'old_str', 'new_str'],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;

  if (name === 'read_doc_contents') {
    if (!docs[args.doc_id]) throw new Error(`Doc ${args.doc_id} not found`);
    return { content: [{ type: 'text', text: docs[args.doc_id] }] };
  }

  if (name === 'edit_document') {
    if (!docs[args.doc_id]) throw new Error(`Doc ${args.doc_id} not found`);
    docs[args.doc_id] = docs[args.doc_id].replace(args.old_str, args.new_str);
    return { content: [{ type: 'text', text: 'Document updated successfully.' }] };
  }

  throw new Error(`Unknown tool: ${name}`);
});

// ── RESOURCES ─────────────────────────────────────────────────────────────────
server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [
    { uri: 'docs://documents', name: 'All documents', mimeType: 'application/json' },
    ...Object.keys(docs).map(id => ({
      uri: `docs://documents/${id}`, name: id, mimeType: 'text/plain',
    })),
  ],
}));

server.setRequestHandler(ReadResourceRequestSchema, async (req) => {
  const { uri } = req.params;
  if (uri === 'docs://documents') {
    return { contents: [{ uri, mimeType: 'application/json', text: JSON.stringify(Object.keys(docs)) }] };
  }
  const docId = uri.replace('docs://documents/', '');
  if (!docs[docId]) throw new Error(`Doc ${docId} not found`);
  return { contents: [{ uri, mimeType: 'text/plain', text: docs[docId] }] };
});

// ── PROMPTS ───────────────────────────────────────────────────────────────────
server.setRequestHandler(ListPromptsRequestSchema, async () => ({
  prompts: [
    {
      name: 'format',
      description: 'Rewrites the contents of the document in Markdown format.',
      arguments: [{ name: 'doc_id', description: 'Id of document to format', required: true }],
    },
    {
      name: 'summarize',
      description: 'Summarizes the document in a few sentences.',
      arguments: [{ name: 'doc_id', description: 'Id of document to summarize', required: true }],
    },
  ],
}));

server.setRequestHandler(GetPromptRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;

  if (name === 'format') {
    return {
      messages: [{
        role: 'user',
        content: { type: 'text', text: `Reformat document "${args.doc_id}" using markdown syntax — add headers, bullets, tables as needed. Use the edit_document tool to save changes. Don't explain your changes, just respond with the final formatted version.` },
      }],
    };
  }
  if (name === 'summarize') {
    return {
      messages: [{
        role: 'user',
        content: { type: 'text', text: `Summarize document "${args.doc_id}" in 2-3 sentences. Use read_doc_contents to read it first.` },
      }],
    };
  }
  throw new Error(`Unknown prompt: ${name}`);
});

// Start server
const transport = new StdioServerTransport();
await server.connect(transport);

# MERN Claude API Explorer & MCP Master Agent

A complete MERN (MongoDB, Express, React, NodeJS) stack application demonstrating advanced agentic AI capabilities, inspired by the official Anthropic "Claude Code in Action" and "Model Context Protocol (MCP)" courses.

## 🌟 Key Features

### 👑 Unified Master Agent
A fully autonomous chat agent supporting:
- **Multimodal Vision:** Upload images and have the AI analyze them.
- **Thinking Mode:** Configurable extended reasoning blocks (Chain of Thought).
- **Tool Use (Function Calling):** Local filesystem access, terminal command execution, and more.
- **Slash Commands:** Integrated `/clear` and `/help` for quick UI interactions.

### 🤖 Model Context Protocol (MCP) Implementation
This repository includes a full MCP Server and Client written in Javascript:
- **Tools:** Dynamic document reading and editing capabilities (`read_doc_contents`, `edit_document`).
- **Resources:** Exposes an in-memory document database to the AI with `docs://` schemas.
- **Prompts:** Pre-crafted workflow instructions (e.g., `/format`, `/summarize`) using MCP prompt injection.
- **Context Injection:** Type `@docName` in chat to automatically load document data into the context window.

### 🗂️ RAG Pipeline (Retrieval-Augmented Generation)
- **Vector Search:** Cosine similarity retrieval over embedded documents.
- **BM25 Search:** Keyword-based sparse retrieval.
- **Hybrid Search:** Combines Vector and BM25 results using Reciprocal Rank Fusion (RRF) for highly accurate context retrieval.
- **Chunking Demos:** Character, Sentence, and Section-based document splitting.

### 📓 Advanced AI Capabilities (Notebook Demos)
- **Caching:** Prompt caching techniques to reduce latency and token usage.
- **Streaming:** Real-time Token streaming with SSE (Server-Sent Events) for fast response times.
- **Prompt Evals:** Automated evaluation criteria for dataset generation.
- **Document Q&A & Citations:** Generates answers and shows exactly which lines in the source document they originated from.

---

## 🛠️ Tech Stack

- **Frontend:** React.js, Vite, Lucide-React (Icons), custom CSS minimalist design.
- **Backend:** Node.js, Express.js.
- **AI Integration:** `@anthropic-ai/sdk`, integrated dynamically with custom LLM provider adapters (supports Gemini/Ollama fallbacks).
- **MCP Protocol:** `@modelcontextprotocol/sdk` (StdioServerTransport).

---

## 🚀 Getting Started

### 1. Prerequisites
- Node.js (v18+)
- Local LLM via Ollama (e.g., `qwen2.5:0.5b`) OR API Keys for Gemini/Claude.

### 2. Setup

Clone the repository and install dependencies for the root, backend, and frontend.

```bash
# Install root dependencies (concurrently)
npm install

# Setup backend
cd backend
npm install

# Setup frontend
cd ../frontend
npm install
```

### 3. Environment Variables
Create a `.env` file in the `/backend` directory:
```env
PORT=5000
LLM_PROVIDER=ollama # or gemini/claude
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=qwen2.5:0.5b
```

### 4. Running the App
Run the full stack concurrently from the root directory:
```bash
npm run dev
```

The React frontend will be available at `http://localhost:5173/` and the Express backend at `http://localhost:5000/`.

---

## 🤝 Contributing
Contributions are welcome! Whether you are exploring the Model Context Protocol, testing out new open-source models with Ollama, or building more advanced RAG pipelines, feel free to open a Pull Request.

## 📄 License
This project is open-source and available for the community to learn from and build upon.

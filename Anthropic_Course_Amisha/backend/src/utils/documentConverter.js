// utils/documentConverter.js — equivalent of tools/document.py
// Converts binary PDF/DOCX to markdown text using mammoth + pdf-parse

import mammoth from 'mammoth';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';

// Equivalent of binary_document_to_markdown()
export async function binaryDocumentToMarkdown(binaryData, fileType) {
  const buffer = Buffer.isBuffer(binaryData) ? binaryData : Buffer.from(binaryData);

  if (fileType === 'docx') {
    const result = await mammoth.convertToMarkdown({ buffer });
    return result.value;
  }

  if (fileType === 'pdf') {
    const result = await pdfParse(buffer);
    // Basic markdown formatting: preserve line breaks, add headers for ALL CAPS lines
    return result.text
      .split('\n')
      .map(line => {
        const trimmed = line.trim();
        if (!trimmed) return '';
        if (trimmed === trimmed.toUpperCase() && trimmed.length > 3 && /[A-Z]/.test(trimmed)) {
          return `## ${trimmed}`;
        }
        return trimmed;
      })
      .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
      .join('\n');
  }

  throw new Error(`Unsupported file type: ${fileType}. Supported: pdf, docx`);
}

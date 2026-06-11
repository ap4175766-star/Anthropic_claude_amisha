// utils/chunking.js — equivalent of 001_chunking.ipynb
// Three chunking strategies: by characters, by sentences, by markdown sections

// chunk_by_char — fixed character windows with overlap
export function chunkByChar(text, chunkSize = 150, chunkOverlap = 20) {
  const chunks = [];
  let startIdx = 0;

  while (startIdx < text.length) {
    const endIdx = Math.min(startIdx + chunkSize, text.length);
    chunks.push(text.slice(startIdx, endIdx));
    startIdx = endIdx < text.length ? endIdx - chunkOverlap : text.length;
  }
  return chunks;
}

// chunk_by_sentence — groups N sentences with 1-sentence overlap
export function chunkBySentence(text, maxSentencesPerChunk = 5, overlapSentences = 1) {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks = [];
  let startIdx = 0;

  while (startIdx < sentences.length) {
    const endIdx = Math.min(startIdx + maxSentencesPerChunk, sentences.length);
    chunks.push(sentences.slice(startIdx, endIdx).join(' '));
    startIdx += maxSentencesPerChunk - overlapSentences;
    if (startIdx < 0) startIdx = 0;
  }
  return chunks;
}

// chunk_by_section — splits on markdown ## headers
export function chunkBySection(documentText) {
  return documentText.split(/\n## /);
}

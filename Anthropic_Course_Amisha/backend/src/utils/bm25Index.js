// utils/bm25Index.js — equivalent of BM25Index class in 004_bm25.ipynb + 005_hybrid.ipynb

class BM25Index {
  constructor(k1 = 1.5, b = 0.75, tokenizer = null) {
    this.documents = [];
    this._corpusTokens = [];
    this._docLen = [];
    this._docFreqs = {};
    this._avgDocLen = 0;
    this._idf = {};
    this._indexBuilt = false;
    this.k1 = k1;
    this.b = b;
    this._tokenizer = tokenizer || this._defaultTokenizer;
  }

  _defaultTokenizer(text) {
    return text.toLowerCase().split(/\W+/).filter(Boolean);
  }

  _updateStats(docTokens) {
    this._docLen.push(docTokens.length);
    const seen = new Set();
    for (const token of docTokens) {
      if (!seen.has(token)) {
        this._docFreqs[token] = (this._docFreqs[token] || 0) + 1;
        seen.add(token);
      }
    }
    this._indexBuilt = false;
  }

  _calculateIdf() {
    const N = this.documents.length;
    this._idf = {};
    for (const [term, freq] of Object.entries(this._docFreqs)) {
      this._idf[term] = Math.log(((N - freq + 0.5) / (freq + 0.5)) + 1);
    }
  }

  _buildIndex() {
    if (!this.documents.length) {
      this._avgDocLen = 0; this._idf = {}; this._indexBuilt = true; return;
    }
    this._avgDocLen = this._docLen.reduce((a, b) => a + b, 0) / this.documents.length;
    this._calculateIdf();
    this._indexBuilt = true;
  }

  addDocument(document) {
    if (!document?.content) throw new Error("Document must have 'content' key");
    const tokens = this._defaultTokenizer(document.content);
    this.documents.push(document);
    this._corpusTokens.push(tokens);
    this._updateStats(tokens);
  }

  addDocuments(documents) {
    for (const doc of documents) this.addDocument(doc);
  }

  _bm25Score(queryTokens, docIndex) {
    if (!this._indexBuilt) this._buildIndex();
    let score = 0;
    const docTokens = this._corpusTokens[docIndex];
    const termFreqs = {};
    for (const t of docTokens) termFreqs[t] = (termFreqs[t] || 0) + 1;
    const docLen = this._docLen[docIndex];

    for (const token of queryTokens) {
      if (!(token in this._idf)) continue;
      const idf = this._idf[token];
      const tf = termFreqs[token] || 0;
      const num = idf * tf * (this.k1 + 1);
      const den = tf + this.k1 * (1 - this.b + this.b * (docLen / this._avgDocLen));
      score += num / (den + 1e-9);
    }
    return score;
  }

  search(queryText, k = 1, normFactor = 0.1) {
    if (!this.documents.length) return [];
    if (!this._indexBuilt) this._buildIndex();
    if (this._avgDocLen === 0) return [];

    const queryTokens = this._defaultTokenizer(queryText);
    if (!queryTokens.length) return [];

    const rawScores = this.documents
      .map((doc, i) => ({ doc, score: this._bm25Score(queryTokens, i) }))
      .filter(x => x.score > 1e-9)
      .sort((a, b) => b.score - a.score)
      .slice(0, k)
      .map(({ doc, score }) => [doc, Math.exp(-normFactor * score)]);

    return rawScores.sort((a, b) => a[1] - b[1]);
  }

  get length() { return this.documents.length; }
}

export default BM25Index;

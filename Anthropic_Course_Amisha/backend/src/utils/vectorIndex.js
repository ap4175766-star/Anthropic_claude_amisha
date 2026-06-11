// utils/vectorIndex.js — equivalent of VectorIndex class in 003_vectordb.ipynb + 005_hybrid.ipynb

class VectorIndex {
  constructor(distanceMetric = 'cosine', embeddingFn = null) {
    if (!['cosine', 'euclidean'].includes(distanceMetric)) {
      throw new Error("distance_metric must be 'cosine' or 'euclidean'");
    }
    this.vectors = [];
    this.documents = [];
    this._vectorDim = null;
    this._distanceMetric = distanceMetric;
    this._embeddingFn = embeddingFn;
  }

  async addDocument(document) {
    if (!this._embeddingFn) throw new Error('Embedding function not provided');
    if (!document?.content) throw new Error("Document must have 'content' key");
    const vector = await this._embeddingFn(document.content);
    this.addVector(vector, document);
  }

  async addDocuments(documents) {
    if (!this._embeddingFn) throw new Error('Embedding function not provided');
    const contents = documents.map((d, i) => {
      if (!d?.content) throw new Error(`Document at index ${i} must have 'content' key`);
      return d.content;
    });
    const vectors = await this._embeddingFn(contents);
    vectors.forEach((vec, i) => this.addVector(vec, documents[i]));
  }

  addVector(vector, document) {
    if (!document?.content) throw new Error("Document must have 'content' key");
    if (this.vectors.length === 0) this._vectorDim = vector.length;
    else if (vector.length !== this._vectorDim) throw new Error(`Vector dim mismatch: expected ${this._vectorDim}`);
    this.vectors.push([...vector]);
    this.documents.push(document);
  }

  async search(query, k = 1) {
    if (this.vectors.length === 0) return [];
    let queryVector;

    if (typeof query === 'string') {
      if (!this._embeddingFn) throw new Error('Embedding function required for string query');
      queryVector = await this._embeddingFn(query);
    } else {
      queryVector = query;
    }

    const distFn = this._distanceMetric === 'cosine'
      ? this._cosineDistance.bind(this)
      : this._euclideanDistance.bind(this);

    const distances = this.vectors.map((vec, i) => ({
      dist: distFn(queryVector, vec),
      doc: this.documents[i],
    }));

    distances.sort((a, b) => a.dist - b.dist);
    return distances.slice(0, k).map(({ doc, dist }) => [doc, dist]);
  }

  _euclideanDistance(v1, v2) {
    return Math.sqrt(v1.reduce((sum, x, i) => sum + (x - v2[i]) ** 2, 0));
  }

  _dotProduct(v1, v2) {
    return v1.reduce((sum, x, i) => sum + x * v2[i], 0);
  }

  _magnitude(v) {
    return Math.sqrt(v.reduce((sum, x) => sum + x * x, 0));
  }

  _cosineDistance(v1, v2) {
    const m1 = this._magnitude(v1);
    const m2 = this._magnitude(v2);
    if (m1 === 0 && m2 === 0) return 0;
    if (m1 === 0 || m2 === 0) return 1;
    const similarity = Math.max(-1, Math.min(1, this._dotProduct(v1, v2) / (m1 * m2)));
    return 1 - similarity;
  }

  get length() { return this.vectors.length; }
}

export default VectorIndex;

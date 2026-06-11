// utils/hybridRetriever.js — equivalent of Retriever class in 005_hybrid.ipynb
// Combines VectorIndex + BM25Index using Reciprocal Rank Fusion (RRF)

class HybridRetriever {
  constructor(...indexes) {
    if (indexes.length === 0) throw new Error('At least one index must be provided');
    this._indexes = indexes;
  }

  addDocument(document) {
    for (const index of this._indexes) index.addDocument(document);
  }

  async addDocuments(documents) {
    for (const index of this._indexes) await index.addDocuments(documents);
  }

  async search(queryText, k = 1, kRrf = 60) {
    if (typeof queryText !== 'string') throw new Error('Query must be a string');
    if (k <= 0) throw new Error('k must be positive');

    // Get results from each index
    const allResults = await Promise.all(
      this._indexes.map(index => index.search(queryText, k * 5))
    );

    // Reciprocal Rank Fusion
    const docRanks = new Map();

    for (let idxI = 0; idxI < allResults.length; idxI++) {
      const results = allResults[idxI];
      for (let rank = 0; rank < results.length; rank++) {
        const [doc] = results[rank];
        const docId = doc.content; // use content as unique key

        if (!docRanks.has(docId)) {
          docRanks.set(docId, { doc, ranks: new Array(this._indexes.length).fill(Infinity) });
        }
        docRanks.get(docId).ranks[idxI] = rank + 1;
      }
    }

    // Calculate RRF score: sum of 1 / (kRrf + rank) for each index
    const calcRrf = (ranks) =>
      ranks.reduce((sum, r) => r !== Infinity ? sum + 1.0 / (kRrf + r) : sum, 0);

    const scored = [...docRanks.values()]
      .map(({ doc, ranks }) => [doc, calcRrf(ranks)])
      .filter(([, score]) => score > 0)
      .sort((a, b) => b[1] - a[1]);

    return scored.slice(0, k);
  }
}

export default HybridRetriever;

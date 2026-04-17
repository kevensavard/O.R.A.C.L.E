'use strict';
require('dotenv').config();
const { Pinecone } = require('@pinecone-database/pinecone');

let index = null;

async function getIndex() {
  if (index) return index;

  const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
  index = pc.index('oracle-events');
  return index;
}

async function upsertEventEmbedding(eventId, embedding, metadata = {}) {
  try {
    const idx = await getIndex();
    await idx.upsert([{
      id: eventId,
      values: embedding,
      metadata,
    }]);
  } catch (err) {
    console.warn(`[pinecone] upsert failed: ${err.message}`);
  }
}

async function querySimilar(embedding, topK = 5) {
  try {
    const idx = await getIndex();
    const result = await idx.query({
      vector: embedding,
      topK,
      includeMetadata: true,
    });
    return result.matches || [];
  } catch (err) {
    console.warn(`[pinecone] query failed: ${err.message}`);
    return [];
  }
}

module.exports = { upsertEventEmbedding, querySimilar };

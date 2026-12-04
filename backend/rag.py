"""Minimal RAG pipeline: chunk documents, embed with Ollama, store in MySQL,
retrieve by cosine similarity, and inject chunks into the chat bot context."""
import os
import json
import math
import re
import ollama
from db import query

EMBED_MODEL = os.getenv('RAG_EMBED_MODEL', 'nomic-embed-text')
CHUNK_SIZE = 900
CHUNK_OVERLAP = 150
TOP_K = int(os.getenv('RAG_TOP_K', '4'))

_ready = False


def ensure_table():
    global _ready
    if _ready:
        return
    query("""
        CREATE TABLE IF NOT EXISTS rag_chunks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            source VARCHAR(255) NOT NULL,
            chunk_index INT NOT NULL DEFAULT 0,
            chunk_text TEXT NOT NULL,
            embedding TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_source (source)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    """, commit=True)
    _ready = True


def chunk_text(text, size=CHUNK_SIZE, overlap=CHUNK_OVERLAP):
    text = re.sub(r'\s+', ' ', (text or '').strip())
    if not text:
        return []
    chunks, start = [], 0
    while start < len(text):
        end = min(start + size, len(text))
        # prefer breaking on sentence/word boundary
        if end < len(text):
            boundary = max(text.rfind('. ', start, end), text.rfind(' ', start, end))
            if boundary > start + size // 2:
                end = boundary + 1
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return chunks


def embed(text):
    """Return embedding vector for a single string via Ollama."""
    resp = ollama.embeddings(model=EMBED_MODEL, prompt=text)
    return resp['embedding']


def embed_batch(texts):
    return [embed(t) for t in texts]


def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(x * x for x in b))
    return dot / (na * nb) if na and nb else 0.0


def add_document(source, text):
    """Chunk + embed + store a document. Returns number of chunks stored."""
    ensure_table()
    chunks = chunk_text(text)
    if not chunks:
        return 0
    # remove previous version of this source
    query("DELETE FROM rag_chunks WHERE source=%s", (source,), commit=True)
    for i, chunk in enumerate(chunks):
        vec = embed(chunk)
        query(
            "INSERT INTO rag_chunks (source, chunk_index, chunk_text, embedding) VALUES (%s,%s,%s,%s)",
            (source, i, chunk, json.dumps(vec)),
            commit=True,
        )
    return len(chunks)


def list_sources():
    ensure_table()
    return query("""
        SELECT source, COUNT(*) AS chunks, MAX(created_at) AS updated_at
        FROM rag_chunks GROUP BY source ORDER BY source
    """) or []


def delete_source(source):
    ensure_table()
    query("DELETE FROM rag_chunks WHERE source=%s", (source,), commit=True)


def search(query_text, top_k=TOP_K):
    """Return the most similar chunks: [{'source','chunk_text','score'}]."""
    ensure_table()
    rows = query("SELECT id, source, chunk_text, embedding FROM rag_chunks") or []
    if not rows:
        return []
    qvec = embed(query_text)
    scored = []
    for r in rows:
        try:
            vec = json.loads(r['embedding'])
        except (TypeError, ValueError):
            continue
        scored.append({
            'source': r['source'],
            'chunk_text': r['chunk_text'],
            'score': cosine(qvec, vec),
        })
    scored.sort(key=lambda x: x['score'], reverse=True)
    # drop near-zero matches
    return [s for s in scored[:top_k] if s['score'] > 0.15]


def retrieve_context(message, top_k=TOP_K):
    """Convenience wrapper used by the chat bot. Returns '' on any failure."""
    try:
        hits = search(message, top_k=top_k)
    except Exception:
        return ''
    if not hits:
        return ''
    parts = ['Retrieved document excerpts (use only if relevant):']
    for h in hits:
        parts.append(f"[{h['source']}] {h['chunk_text']}")
    return '\n'.join(parts)

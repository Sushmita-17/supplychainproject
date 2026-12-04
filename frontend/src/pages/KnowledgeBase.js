import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import API from '../utils/api';

export default function KnowledgeBase() {
  const { user } = useAuth();
  const canManage = ['admin', 'staff'].includes(user?.role);

  const [docs, setDocs] = useState([]);
  const [indexing, setIndexing] = useState(false);
  const [form, setForm] = useState({ source: '', text: '' });
  const [query, setQuery] = useState('');
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const fileRef = useRef(null);

  const fetchDocs = async () => {
    try {
      const res = await API.get('/rag/documents');
      setDocs(res.data.documents || []);
    } catch (e) {
      toast.error('Failed to load documents');
    }
  };

  useEffect(() => { fetchDocs(); }, []);

  const indexDocument = async () => {
    if (!form.source.trim() || !form.text.trim()) {
      toast.error('Source name and text are required');
      return;
    }
    setIndexing(true);
    try {
      const res = await API.post('/rag/documents', form);
      toast.success(res.data.message || 'Document indexed');
      setForm({ source: '', text: '' });
      fetchDocs();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to index document');
    }
    setIndexing(false);
  };

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm(f => ({
        ...f,
        source: f.source || file.name.replace(/\.[^.]+$/, ''),
        text: f.text ? `${f.text}\n\n${reader.result}` : reader.result,
      }));
      toast.success(`Loaded ${file.name}`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const deleteDoc = async (source) => {
    if (!window.confirm(`Delete "${source}" and all its chunks?`)) return;
    try {
      await API.delete(`/rag/documents/${encodeURIComponent(source)}`);
      toast.success('Deleted');
      fetchDocs();
    } catch (e) {
      toast.error('Failed to delete');
    }
  };

  const runSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    setResults(null);
    try {
      const res = await API.post('/rag/search', { query });
      setResults(res.data.results || []);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Search failed');
      setResults([]);
    }
    setSearching(false);
  };

  const card = {
    background: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', padding: '24px',
  };

  return (
    <div style={{ padding: '24px', maxWidth: '960px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: '#1e293b', margin: 0 }}>
          🧠 Knowledge Base
        </h1>
        <p style={{ color: '#64748b', marginTop: '4px' }}>
          Documents indexed here are retrieved by the AI assistant (RAG) when answering questions.
        </p>
      </div>

      {/* Index document — admin/staff only */}
      {canManage && (
        <div style={{ ...card, marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1e293b', marginBottom: '16px' }}>
            📥 Index a Document
          </h3>
          <div style={{ marginBottom: '14px' }}>
            <label style={{ fontSize: '13px', fontWeight: 500, color: '#374151', display: 'block', marginBottom: '6px' }}>
              Source name
            </label>
            <input
              placeholder="e.g. supplier-policy, product-manual, faq"
              value={form.source}
              onChange={e => setForm({ ...form, source: e.target.value })}
              style={inputStyle}
            />
          </div>
          <div style={{ marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 500, color: '#374151' }}>
                Document text (.txt / .md supported)
              </label>
              <button onClick={() => fileRef.current?.click()}
                style={{ ...btnStyle, background: '#f1f5f9', color: '#334155', padding: '6px 14px', fontSize: '13px' }}>
                📄 Upload file
              </button>
              <input ref={fileRef} type="file" accept=".txt,.md,.csv,.text" style={{ display: 'none' }} onChange={handleFile} />
            </div>
            <textarea
              placeholder="Paste document content here..."
              value={form.text}
              onChange={e => setForm({ ...form, text: e.target.value })}
              rows={8}
              style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit', lineHeight: '1.6' }}
            />
            <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '4px', textAlign: 'right' }}>
              {form.text.length.toLocaleString()} characters
            </div>
          </div>
          <button onClick={indexDocument} disabled={indexing}
            style={{
              padding: '12px 28px',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              color: '#fff', border: 'none', borderRadius: '8px',
              cursor: 'pointer', fontWeight: 600, fontSize: '14px',
              opacity: indexing ? 0.6 : 1,
            }}>
            {indexing ? 'Indexing...' : 'Index Document'}
          </button>
        </div>
      )}

      {/* Indexed documents */}
      <div style={{ ...card, marginBottom: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1e293b', marginBottom: '16px' }}>
          📚 Indexed Documents ({docs.length})
        </h3>
        {docs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '32px', color: '#94a3b8', fontSize: '14px' }}>
            No documents indexed yet.
            {canManage ? ' Add one above to enable document-aware chat.' : ''}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {docs.map(d => (
              <div key={d.source} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '12px 16px', border: '1px solid #e2e8f0', borderRadius: '8px',
              }}>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#1e293b' }}>{d.source}</div>
                  <div style={{ fontSize: '12px', color: '#94a3b8', marginTop: '2px' }}>
                    {d.chunks} chunks · updated {d.updated_at ? new Date(d.updated_at).toLocaleString() : '—'}
                  </div>
                </div>
                {canManage && (
                  <button onClick={() => deleteDoc(d.source)}
                    style={{
                      padding: '6px 14px', background: '#fee2e2', color: '#dc2626',
                      border: 'none', borderRadius: '6px', cursor: 'pointer',
                      fontWeight: 600, fontSize: '13px',
                    }}>
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Test retrieval */}
      <div style={card}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1e293b', marginBottom: '16px' }}>
          🔍 Test Retrieval
        </h3>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '16px' }}>
          <input
            placeholder="Ask a question to see which chunks would be retrieved..."
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && runSearch()}
            style={{ ...inputStyle, flex: 1 }}
          />
          <button onClick={runSearch} disabled={searching || !query.trim()}
            style={{ ...btnStyle, opacity: searching || !query.trim() ? 0.6 : 1 }}>
            {searching ? 'Searching...' : 'Search'}
          </button>
        </div>
        {results !== null && (
          results.length === 0 ? (
            <div style={{ color: '#94a3b8', fontSize: '14px' }}>
              No relevant chunks found (or knowledge base is empty).
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {results.map((r, i) => (
                <div key={i} style={{
                  padding: '12px 16px', border: '1px solid #e2e8f0', borderRadius: '8px',
                  background: '#f8fafc',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#6366f1' }}>
                      📄 {r.source}
                    </span>
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                      score {(r.score * 100).toFixed(1)}%
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '13px', color: '#374151', lineHeight: '1.6' }}>
                    {r.chunk_text}
                  </p>
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  );
}

const inputStyle = {
  width: '100%', padding: '10px 12px',
  border: '1px solid #e2e8f0', borderRadius: '8px',
  fontSize: '14px', outline: 'none', boxSizing: 'border-box',
  color: '#1e293b',
};

const btnStyle = {
  padding: '10px 20px', background: '#6366f1', color: '#fff',
  border: 'none', borderRadius: '8px', cursor: 'pointer',
  fontWeight: 600, fontSize: '14px', whiteSpace: 'nowrap',
};

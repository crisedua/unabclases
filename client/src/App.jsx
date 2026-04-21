import { useState } from 'react';

function formatTimestamp(seconds) {
  const s = Number(seconds);
  if (!Number.isFinite(s)) return '';
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function extractSegments(data) {
  if (!data) return [];
  const items = Array.isArray(data) ? data : [data];

  for (const item of items) {
    if (Array.isArray(item?.transcript)) return item.transcript;
    if (Array.isArray(item?.data)) return item.data;
  }

  if (items.every((i) => typeof i?.text === 'string')) return items;
  return [];
}

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [raw, setRaw] = useState(null);
  const [error, setError] = useState('');
  const [showRaw, setShowRaw] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim()) return;

    setLoading(true);
    setError('');
    setRaw(null);

    try {
      const res = await fetch('/api/transcript', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoUrl: url.trim() })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);

      setRaw(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const segments = extractSegments(raw);
  const fullText = segments.map((s) => s.text).filter(Boolean).join(' ');

  const copyText = () => {
    navigator.clipboard.writeText(fullText);
  };

  return (
    <div className="container">
      <h1>YouTube Transcript Extractor</h1>
      <p className="subtitle">Powered by Apify · pintostudio/youtube-transcript-scraper</p>

      <form onSubmit={handleSubmit}>
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://www.youtube.com/watch?v=..."
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Extracting…' : 'Get Transcript'}
        </button>
      </form>

      {error && <div className="error">Error: {error}</div>}

      {raw && (
        <div className="results">
          <div className="results-header">
            <h2>Transcript</h2>
            <div className="actions">
              {fullText && (
                <button type="button" onClick={copyText} className="secondary">
                  Copy text
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowRaw((s) => !s)}
                className="secondary"
              >
                {showRaw ? 'Hide raw JSON' : 'Show raw JSON'}
              </button>
            </div>
          </div>

          {segments.length > 0 ? (
            <div className="transcript">
              {segments.map((seg, i) => (
                <div key={i} className="segment">
                  {(seg.start ?? seg.offset) !== undefined && (
                    <span className="timestamp">
                      {formatTimestamp(seg.start ?? seg.offset)}
                    </span>
                  )}
                  <span className="text">{seg.text}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty">
              No transcript segments found. Check the raw response below.
            </p>
          )}

          {showRaw && (
            <pre className="raw">{JSON.stringify(raw, null, 2)}</pre>
          )}
        </div>
      )}
    </div>
  );
}

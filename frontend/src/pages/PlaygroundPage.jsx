import { useEffect, useRef, useState } from 'react';
import CustomSelect from '../components/CustomSelect';
import JsonViewer from '../components/JsonViewer';
import CodeSnippet from '../components/CodeSnippet';
import { useOrigin } from '../lib/site';

const PRESET_ENDPOINTS = [
  { value: '/v1/lookup/ipc/420', label: 'GET /v1/lookup/ipc/420 (IPC 420 -> BNS 318(4))' },
  { value: '/v1/lookup/bns/103', label: 'GET /v1/lookup/bns/103 (BNS 103 -> IPC 302)' },
  { value: '/v1/lookup/crpc/438', label: 'GET /v1/lookup/crpc/438 (CrPC 438 -> BNSS 482)' },
  { value: '/v1/lookup/iea/65B', label: 'GET /v1/lookup/iea/65B (IEA 65B -> BSA 63)' },
  { value: '/v1/crosswalk?pair=ipc-bns&change=new&limit=10', label: 'GET /v1/crosswalk?pair=ipc-bns&change=new&limit=10' },
  { value: '/v1/crosswalk/iea-bsa?limit=10', label: 'GET /v1/crosswalk/iea-bsa?limit=10' },
  { value: '/v1/codes', label: 'GET /v1/codes' },
  { value: '/v1/meta', label: 'GET /v1/meta' },
  { value: '/health', label: 'GET /health' },
];

export default function PlaygroundPage() {
  const origin = useOrigin();
  const [selectedPreset, setSelectedPreset] = useState(PRESET_ENDPOINTS[0].value);
  const [customPath, setCustomPath] = useState(PRESET_ENDPOINTS[0].value);
  const [statusLine, setStatusLine] = useState('');
  const [responseData, setResponseData] = useState(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef(null);

  async function executeRequest(targetPath) {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setStatusLine('');
    try {
      const res = await fetch(targetPath, { signal: controller.signal });
      const data = await res.json();
      setStatusLine(`HTTP ${res.status}`);
      setResponseData(data);
    } catch (err) {
      if (err.name !== 'AbortError') {
        setStatusLine('Request failed');
        setResponseData({ error: err.message });
      }
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }

  useEffect(() => {
    executeRequest(PRESET_ENDPOINTS[0].value);
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  function handlePresetChange(val) {
    setSelectedPreset(val);
    setCustomPath(val);
    executeRequest(val);
  }

  return (
    <div className="page-stack">
      <section className="card">
        <p className="eyebrow">Live HTTP Explorer</p>
        <h1>Interactive API Playground</h1>
        <p className="lead">Test live GET queries against the Express backend without API keys or headers.</p>

        <div className="pg-controls">
          <CustomSelect
            id="pg-preset"
            label="Preset Endpoint"
            value={selectedPreset}
            onChange={handlePresetChange}
            options={PRESET_ENDPOINTS}
            allowEmpty={false}
          />
          <form
            className="pg-path-form"
            onSubmit={(e) => {
              e.preventDefault();
              executeRequest(customPath.trim() || '/health');
            }}
          >
            <label className="text-field" htmlFor="pg-path">
              <span className="field-label">Request Path</span>
              <input
                id="pg-path"
                aria-label="Request path"
                type="text"
                className="text-control mono-input"
                value={customPath}
                onChange={(e) => setCustomPath(e.target.value)}
              />
            </label>
            <div className="form-submit-wrap">
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Sending…' : 'Send Request'}
              </button>
            </div>
          </form>
        </div>

        <CodeSnippet label="curl command" code={`curl -i "${origin}${customPath}"`} />

        {statusLine && <p className="pg-status">{statusLine}</p>}
        {responseData && <JsonViewer data={responseData} label="Playground JSON response" />}
      </section>
    </div>
  );
}

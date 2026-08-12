import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

async function getFlows() {
  const response = await fetch('/api/flows');
  if (!response.ok) throw new Error('Unable to load flow catalog');
  return response.json();
}

function App() {
  const [flows, setFlows] = useState([]);
  const [changedPaths, setChangedPaths] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [message, setMessage] = useState('Loading flow catalog...');
  const [run, setRun] = useState(null);

  const affected = useMemo(() => flows.filter(flow => flow.affected && flow.selectable), [flows]);
  const enabled = useMemo(() => flows.filter(flow => flow.enabled), [flows]);

  async function refresh() {
    try {
      const result = await getFlows();
      setFlows(result.flows);
      setChangedPaths(result.changedPaths || []);
      setSelected(new Set(result.flows.filter(flow => flow.affected && flow.selectable).map(flow => flow.id)));
      setMessage(result.changedPaths?.length ? `${result.changedPaths.length} changed files analyzed` : 'No Git changes detected');
    } catch (error) {
      setMessage(error.message);
    }
  }

  useEffect(() => { refresh(); }, []);

  function toggleSelection(id) {
    setSelected(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  async function toggleEnabled(flow, value) {
    await fetch(`/api/flows/${flow.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ enabled: value }) });
    await refresh();
  }

  async function startRun(mode, ids) {
    setMessage('Creating Playwright run...');
    const response = await fetch('/api/runs', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode, flowIds: ids }) });
    const created = await response.json();
    setRun(created);
    setMessage(`Run ${created.id} is ${created.status}`);
    const poll = async () => {
      const result = await fetch(`/api/runs/${created.id}`).then(value => value.json());
      setRun(result);
      setMessage(`Run ${result.id} is ${result.status}`);
      if (['passed', 'failed', 'cancelled'].includes(result.status)) return;
      window.setTimeout(poll, 1000);
    };
    window.setTimeout(poll, 500);
  }

  return (
    <main>
      <header>
        <div><p className="eyebrow">PROJECT E2E</p><h1>Flow Center</h1><p className="subtle">{message}</p></div>
        <div className="actions">
          <button type="button" onClick={refresh}>Analyze changes</button>
          <button type="button" className="primary" onClick={() => startRun('affected', affected.map(flow => flow.id))}>Run affected flows</button>
        </div>
      </header>
      <section className="summary" aria-label="Flow summary">
        <div><strong>{enabled.length}</strong><span>Enabled flows</span></div>
        <div><strong>{affected.length}</strong><span>Affected flows</span></div>
        <div><strong>{run?.status || '--'}</strong><span>Latest run</span></div>
      </section>
      <section className="flows">
        <div className="section-heading">
          <div><h2>Core flows</h2><p>{changedPaths.length ? `${changedPaths.length} Git changes are in scope.` : 'No Git changes are currently in scope.'}</p></div>
          <div className="actions"><button type="button" onClick={() => startRun('selected', [...selected])}>Run selected</button><button type="button" onClick={() => startRun('all', enabled.map(flow => flow.id))}>Run all flows</button></div>
        </div>
        <div className="table-wrap"><table><thead><tr><th aria-label="Select" /><th>Flow</th><th>Category</th><th>Selection reason</th><th>Enabled</th></tr></thead>
          <tbody>{flows.map(flow => (
            <tr key={flow.id}>
              <td><input type="checkbox" checked={selected.has(flow.id)} disabled={!flow.selectable} onChange={() => toggleSelection(flow.id)} aria-label={`Select ${flow.name}`} /></td>
              <td><strong>{flow.name}</strong><code>{flow.id}</code></td>
              <td>{flow.category || 'Uncategorized'}</td>
              <td><span className={flow.affected ? 'badge affected' : 'badge'}>{flow.reasons.length ? flow.reasons.join(' + ') : 'Not affected'}</span></td>
              <td><input type="checkbox" checked={flow.enabled === true} onChange={event => toggleEnabled(flow, event.target.checked)} aria-label={`Enable ${flow.name}`} /></td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);

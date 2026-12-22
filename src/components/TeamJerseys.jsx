import React, { useState } from 'react';
import JerseyCard from './JerseyCard.jsx';
import JerseyEditor from './JerseyEditor.jsx';
import { useJerseys, setJersey } from '../data/jerseys.js';
import { getPlayers } from '../data/players.js';
import HelmetCloseup from './HelmetCloseup.jsx';
import { DESIGNS, helmetDesign, setHelmetDesign } from '../data/drip.js';

// Commissioner's Desk → Teams → a team → Jerseys: the helmet design (stripe, logo...) and all four uniforms. He edits them directly;
// a coach who wants a change just asks him.
export default function TeamJerseys({ team: baseTeam, canControl }) {
  const [design, setDesign] = useState(helmetDesign(baseTeam));
  const team = { ...baseTeam, helmetDesign: design };
  const [version, setVersion] = useState(0);
  const jerseys = useJerseys(team, version);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const model = getPlayers(team.id).find((p) => p.position === 'QB' && p.depth === 'starter') || getPlayers(team.id)[0];
  return (
    <section className="te-jerseys">
      <b>Jerseys</b>
      <small className="dim">Home and Away keep their names. The home team always wears the darker uniform.</small>
      <div className="te-helmet">
        <HelmetCloseup team={team} colors={jerseys[0].colors} model="speedflex" scale={2} />
        <label className="field"><span>Helmet design (all four uniforms)</span>
          <select value={design} disabled={!canControl} onChange={async (e) => { const v = e.target.value; setErr(''); try { await setHelmetDesign(baseTeam.id, v); setDesign(v); } catch (x) { setErr(x.message); } }}>
            {DESIGNS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
      </div>
      {editing ? (
        <JerseyEditor team={team} jersey={editing} model={model} submitLabel="Save jersey"
          onSubmit={(name, colors) => setJersey(team.id, editing.slot, name, colors)} onClose={(ok) => { if (ok) setVersion((v) => v + 1); setEditing(null); }} />
      ) : (
        <div className="jersey-grid">
          {jerseys.map((j) => <JerseyCard key={j.slot} jersey={j} model={model} team={team} onEdit={canControl ? () => setEditing(j) : null} />)}
        </div>
      )}
      {err && <p className="form-error">{err}</p>}
    </section>
  );
}

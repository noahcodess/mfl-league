import React, { useState } from 'react';
import Menu from './Menu.jsx';
import { pickSpecialty } from '../data/jerseys.js';

// One home game's uniform on My Team → Schedule: a menu (Home or one of the two alternates) while picks are open, and once
// an alternate is picked, a switch to have every fan wear that jersey's main color (whiteout, blackout, bloodbath).
// After picks lock (or once the game is played) it's a small tag if this is a specialty game. Each alternate can only be
// worn in one regular-season specialty game, so one already picked for another game is greyed out (taken: those slots).
export default function SpecialtyPick({ game, jerseys, pick, fans, open, left, season, taken = [] }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const alts = jerseys.filter((j) => j.slot >= 3);
  const current = alts.find((j) => j.slot === pick);
  if (!open) return current ? <span className="sp-tag">{current.name}{fans ? ', fans match' : ''}</span> : null;
  const save = async (slot, dress) => {
    setBusy(true); setErr('');
    try { await pickSpecialty(game.id, slot, season, dress); } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <span className={`sp-pick${current ? ' on' : ''}`}>
      <Menu label="Uniform" value={pick || ''} disabled={busy || (!current && left <= 0)} title={!current && left <= 0 ? 'You used both alternate uniform games' : undefined} onPick={(v) => save(v || null, false)}
        options={[{ value: '', label: 'Home uniform', color: jerseys.find((j) => j.slot === 1)?.colors.jersey }, ...alts.map((j) => { const used = taken.includes(j.slot) && j.slot !== pick; return { value: j.slot, label: j.name, color: j.colors.jersey, off: used, note: used ? 'Used' : '' }; })]} />
      {current && (
        <label className={`sp-fans${fans ? ' on' : ''}`} title="The whole crowd shows up in this jersey's main color">
          <input type="checkbox" checked={!!fans} disabled={busy} onChange={(e) => save(current.slot, e.target.checked)} />
          <i style={{ background: current.colors.jersey }} /> Fans match
        </label>
      )}
      {err && <small className="form-error">{err}</small>}
    </span>
  );
}

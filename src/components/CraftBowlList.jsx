import React, { useState } from 'react';
import Menu from './Menu.jsx';
import { byNick } from './TeamPicker.jsx';
import TeamBadge from './TeamBadge.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import { useCraftBowls, saveCraftBowl, deleteCraftBowl, trophyImg } from '../data/craftBowls.js';
import { getTeam } from '../data/teams.js';

const list = (first) => [{ value: '', label: first }, ...byNick().map((t) => ({ value: t.id, label: t.name, color: t.color }))];
const EMPTY = { id: null, season: '', champion: '', runnerUp: '', coach: '', score: '', mvp: '' };

// Commissioner's Desk → Awards → Craft Bowl history: add, fix or remove a champion (season, runner-up, winning coach, score, MVP).
// Coach titles count by the coach's name, so type it the way it shows on his card.
export default function CraftBowlList({ canControl }) {
  const bowls = useCraftBowls() || [];
  const [f, setF] = useState(null);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async () => { setErr(''); try { await saveCraftBowl(f); setF(null); } catch (e) { setErr(e.message); } };
  return (
    <section className="cbl ofc-panel">
      <header><h2><img src={trophyImg()} alt="" height="22" /> Craft Bowl history</h2></header>
      <div className="ofc-body">
      <p className="dk-tip">New winners are added on their own. Use this to add an old one or fix a mistake.</p>
      <ul className="cbl-list">
        {bowls.map((b) => (
          <li key={b.id}>
            <span className="cb-season">{b.season ? `S${b.season}` : 'S?'}</span>
            {getTeam(b.champion) && <TeamBadge team={getTeam(b.champion)} size="sm" />}
            <span><b>{getTeam(b.champion)?.name}</b><small>{[b.runnerUp && `beat ${getTeam(b.runnerUp)?.name}`, b.coach && `Coach ${b.coach}`, b.score].filter(Boolean).join(' · ') || 'Add the details'}</small></span>
            <button className="ofc-btn" disabled={!canControl} onClick={() => setF({ ...EMPTY, ...b, season: b.season ?? '', runnerUp: b.runnerUp || '', coach: b.coach || '', score: b.score || '', mvp: b.mvp || '' })}>Edit</button>
            <ConfirmButton className="ofc-btn dk-bad" label="Remove" disabled={!canControl} title="Remove this Craft Bowl?" tone="bad" yes="Remove" text="The trophy comes off the team and coach." onConfirm={() => deleteCraftBowl(b.id)} />
          </li>
        ))}
      </ul>
      {f ? (
        <div className="cbl-form">
          <label className="field"><span>Season</span><input type="number" min="1" max="99" placeholder="?" value={f.season} onChange={set('season')} /></label>
          <div className="field"><span>Champion</span><Menu label="Champion" value={f.champion} options={list('Pick a team')} onPick={(v) => setF((x) => ({ ...x, champion: v }))} /></div>
          <div className="field"><span>Runner-up</span><Menu label="Runner-up" value={f.runnerUp} options={list('Unknown')} onPick={(v) => setF((x) => ({ ...x, runnerUp: v }))} /></div>
          <label className="field"><span>Winning coach</span><input value={f.coach} maxLength={30} placeholder="Noah" onChange={set('coach')} /></label>
          <label className="field"><span>Score</span><input value={f.score} maxLength={20} placeholder="28-21" onChange={set('score')} /></label>
          <label className="field"><span>MVP</span><input value={f.mvp} maxLength={40} onChange={set('mvp')} /></label>
          {err && <p className="form-error">{err}</p>}
          <div className="cbl-actions"><button className="ofc-btn" onClick={() => setF(null)}>Cancel</button><button className="ofc-main" disabled={!f.champion} onClick={save}>Save</button></div>
        </div>
      ) : <button className="ofc-main" disabled={!canControl} onClick={() => setF(EMPTY)}>Add a Craft Bowl</button>}
      </div>
    </section>
  );
}

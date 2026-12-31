// A coach's career: his record and trophies as a head coach (counted from Season 8, saved in History week), then every team he's been with, newest first.
import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { Loading } from './LoadingScreen.jsx';
import { getTeam } from '../data/teams.js';
import { useTrophyCase } from '../data/trophyCase.js';

const span = (a, b) => (b == null ? `Since Season ${a}` : a === b ? `Season ${a}` : `Seasons ${a} to ${b}`);

export default function CoachCareer({ name, stints }) {
  const tc = useTrophyCase(), c = tc?.coaches?.find((x) => x.coach === name);
  if (!tc) return <Loading />;
  const jobs = (stints?.length ? [...stints].reverse() : (c?.teams || []).map((t) => ({ t }))).filter((j) => getTeam(j.t));
  const facts = c && [['Record', `${c.w}-${c.l}`], ['Win rate', `${Math.round((c.w / Math.max(1, c.w + c.l)) * 100)}%`], ['Playoff trips', c.playoffs], ['Craft Bowls', c.titles], ["Commissioner's Cups", c.cups]];
  return (
    <div className="ccar">
      {facts ? <dl>{facts.map(([label, v]) => <div key={label} className={v === 0 ? 'zero' : ''}><dt>{label}</dt><dd>{v}</dd></div>)}</dl> : <p className="dim">No finished seasons as a head coach yet.</p>}
      {jobs.length > 0 && (
        <ol className="phis">
          {jobs.map((j, i) => { const t = getTeam(j.t); return <li key={i} style={{ '--team': t.color }}><span className="phis-art"><TeamBadge team={t} size="lg" /></span><div><header><b>{t.name}</b><small>{j.from ? span(j.from, j.to) : ''}</small></header>{j.role === 'assistant' && <ul><li><span><b>Assistant coach</b></span></li></ul>}</div></li>; })}
        </ol>
      )}
    </div>
  );
}

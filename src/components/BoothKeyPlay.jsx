import React from 'react';
import PlayArt from './PlayArt.jsx';
import { PixelKey } from './KeyPlayOverlay.jsx';
import { keyPlayOptions, momentText, leadText } from '../lib/keyPlays.js';
import { keyPlaySwitch } from '../data/keyPlayCalls.js';
import { getTeam, isTestMode } from '../data/teams.js';

const ago = (t) => { const m = t ? Math.round((Date.now() - Date.parse(t)) / 60000) : null; return m == null ? 'never been on' : m < 2 ? 'on the site now' : m < 60 ? `last on ${m} min ago` : m < 1440 ? `last on ${Math.round(m / 60)} h ago` : `last on ${Math.round(m / 1440)} d ago`; };
// Why a team's coach does or doesn't get key plays right now.
function reason(w) {
  if (!w) return ['', 'Checking...'];
  if (!w.human) return ['bot', 'Bot coach: no key plays'];
  if (w.switch === 'off') return ['off', 'Switched off by you'];
  if (w.ask) return ['on', w.switch === 'on' ? `Switched on by you · ${ago(w.seen)}` : `Gets key plays · ${ago(w.seen)}`];
  if (isTestMode()) return ['off', 'Test mode: bots call everything. Switch him on to try it'];
  if (w.off) return ['off', 'He turned them off for this game'];
  if (w.misses >= 2) return ['off', 'Missed two in a row: the bot took over'];
  return ['off', `Not on the site (${ago(w.seen)}): the bot calls them`];
}

// Broadcast Booth: everything about key plays. Who gets them (a player coach who's been on the site since 10 minutes before the
// game) with a switch for each team, and the one happening now: the moment, the play clock, the coach's 10 plays and what he
// called. In a test key play the commissioner taps a play here to call it. real: a real game (the switches need one).
export default function BoothKeyPlay({ s, ids, send, gameId, real }) {
  const k = s?.key, team = k && getTeam(k.team), wait = k?.status === 'wait', mine = wait && k.by === 'me';
  const set = async (id, mode) => { await keyPlaySwitch(gameId, id, mode).catch(() => null); send('keyRefresh'); };
  return (
    <section className={`booth-card booth-key${k ? '' : ' idle'}`} style={{ '--tc': team?.color }}>
      <h3>🔑 Key plays</h3>
      {real && ['away', 'home'].map((side) => {
        const id = ids[side], w = s?.who?.[id], [cls, why] = reason(w);
        return (
          <div key={side} className={`bk-team ${cls}`}>
            <img src={getTeam(id).logo} alt="" /><div><b>{getTeam(id).name}</b><small>{why}</small></div>
            {w?.human && <div className="seg">{[['auto', 'Auto'], ['on', 'On'], ['off', 'Off']].map(([m, label]) => <button key={m} className={w.switch === m ? 'on' : ''} onClick={() => set(id, m)}>{label}</button>)}</div>}
          </div>
        );
      })}
      {!k && <p className="dim booth-note">Nothing right now. {real ? 'Auto gives them to a player coach who has been on the site during the game or the 10 minutes before it. On gives them to him anyway.' : 'The moment one comes up, it shows here.'}</p>}
      {k && <>
        <div className="bk-head"><PixelKey className="bk-key" /><div><b>{team.code} · {momentText(k.moment)}</b><small>{leadText(k.moment)} · {mine ? 'Tap a play to call it' : wait ? 'The coach is picking' : { called: `Called: ${k.name}`, bot: 'The bot calls it', delay: 'Clock hit 0: delay of game' }[k.status]}</small></div><span className={`bk-clock${wait && k.left <= 5 ? ' hot' : ''}`}>{wait ? k.left : k.status === 'delay' ? 0 : '✓'}</span></div>
        <div className={`bk-opts${mine ? ' mine' : ''}`}>{keyPlayOptions(k.moment, k.options).map((o) => <button key={o.key} type="button" disabled={!mine} className={`bk-opt${k.name === o.name ? ' on' : ''}`} onClick={() => send('keyPick', o.key)}><PlayArt play={o} color={team.color} /><b>{o.name}</b><small>{o.tag}</small></button>)}</div>
        {mine && <button className="btn small ghost" onClick={() => send('keyPick', 'bot')}>Let the bot call it</button>}
      </>}
    </section>
  );
}

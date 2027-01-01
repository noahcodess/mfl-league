import React from 'react';
import { getTeam } from '../data/teams.js';
import { momentText, leadText } from '../lib/keyPlays.js';

// Broadcast Booth, what's coming up right now: a coach picking a key play (and how long he has), the graphic about to go on air with its one button (deny it), a lineup
// showcase, and the stat card he put up himself. Nothing here says how a play turns out. Empty most of the time.
export default function BoothNext({ s, ids, send }) {
  const k = s.key, team = k && getTeam(k.team), pre = s.pre, t = s.t ?? 0, denied = pre && s.denied?.includes(pre.id), air = pre?.window && t >= pre.window[0], gone = !pre?.window || s.snapped || s.over || t >= pre.window[1];
  const wait = k?.status === 'wait', rows = [];
  if (k && !s.over) rows.push(<div key="k" className="bn hot" style={{ '--tc': team.color }}><img src={team.logo} alt="" /><p><b>{k.def ? 'Defensive key play' : 'Key play'}: {momentText(k.moment)}</b><small>{wait ? `The ${team.code} coach is picking${k.def ? ' the defense' : ''}. ${leadText(k.moment)}` : k.name ? `He called ${k.name}` : { called: 'His call is in', bot: 'The bot calls it', delay: 'He ran out of time: delay of game', late: 'He ran out of time: the bot picks the defense' }[k.status]}</small></p>{wait && <strong className={k.left <= 5 ? 'low' : ''}>{k.left}</strong>}</div>);
  if (pre && !gone) rows.push(<div key="p" className={`bn${denied ? ' off' : ''}`}><p><b>{pre.label}</b><small>{denied ? "Denied. It won't show" : air ? 'On air now' : 'Goes up in a moment'}</small></p>{!denied && <button type="button" onClick={() => send('deny', pre.id)}>Deny</button>}</div>);
  if (s.intro) rows.push(<div key="i" className="bn"><p><b>{s.intro.label} showcase</b><small>{s.intro.when === 'now' ? 'On air now' : `Shows ${s.intro.when}`}</small></p></div>);
  if (s.manual) rows.push(<div key="m" className="bn"><p><b>Your stat card is up</b><small>{s.manual.lines.join(', ')}</small></p><button type="button" onClick={() => send('clearCard')}>Take it down</button></div>);
  return rows.length ? <div className="bn-list">{rows}</div> : null;
}

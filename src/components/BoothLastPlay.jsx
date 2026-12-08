// Broadcast Booth: this play's call and result. Before the snap the call is hidden, and the result stays hidden until the
// play is over (both are already decided, so seeing them early would spoil it). Click twice to unhide early.
import React from 'react';
import Spoiler from './Spoiler.jsx';
import { getTeam } from '../data/teams.js';

export default function BoothLastPlay({ s, ids }) {
  const p = s.play, over = s.post && (s.t ?? 0) >= (s.tEnd ?? 0), call = p.call || p.kind;
  return (
    <p className="booth-last">
      <b>📋 {getTeam(ids[p.off])?.code} · {s.post ? call : <Spoiler key={`c${s.i}`} what="Call hidden until the snap">{call}</Spoiler>}</b>
      {p.pulse ? ` · 🔊 Pulse ${p.pulse.v}${p.pulse.show ? ' (on screen)' : ''}` : ''}
      {p.text ? <> → {over ? p.text : <Spoiler key={`r${s.i}`} what="Result hidden until the play is over">{p.text}</Spoiler>}</> : ' · before the snap'}
    </p>
  );
}

// League → Teams with nobody picked yet: every team A to Z by nickname, big enough to read.
import React from 'react';
import { byNick } from './TeamPicker.jsx';
import { nick } from '../lib/boothTips.js';
import { links } from '../lib/router.js';

export default function TeamList() {
  return (
    <div className="mt tml">
      <a className="back" href={links.league}>← League</a>
      <h1>Teams</h1>
      <nav aria-label="Teams">{byNick().map((t, i) => <a key={t.id} href={links.team(t.id)} style={{ '--c': t.color, '--i': i }}><img src={t.logo} alt="" /><span><small>{t.name.slice(0, -nick(t).length).trim()}</small><b>{nick(t)}</b></span></a>)}</nav>
    </div>
  );
}

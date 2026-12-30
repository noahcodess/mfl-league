// The panel every login step sits in: the MFL logo (or the coach's new team, once we know it), a title and the form.
import React from 'react';
import { leagueLogo } from '../data/logos.js';

export default function AuthCard({ title, sub, team, wide, children }) {
  return (
    <div className="auth">
      <div className={`auth-card${wide ? ' wide' : ''}${team ? ' team' : ''}`} style={team ? { '--tc': team.color } : undefined}>
        <header><img src={team?.logo || leagueLogo.light} alt={team ? '' : 'MFL'} /><h1>{title}</h1>{sub && <p>{sub}</p>}</header>
        {children}
      </div>
    </div>
  );
}

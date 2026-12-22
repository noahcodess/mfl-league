import React from 'react';
import UniformSprite from './UniformSprite.jsx';
import { whereWorn } from '../data/jerseys.js';

// One of a team's four uniforms: the player wearing it, its name, where it can be worn and an Edit button.
export default function JerseyCard({ jersey, model, team, onEdit, editLabel = 'Edit' }) {
  return (
    <div className="jersey-card" style={{ '--jc': jersey.colors.jersey }}>
      <div className="jersey-stage"><UniformSprite colors={jersey.colors} player={model} team={team} scale={3} /></div>
      <b>{jersey.name}</b>
      <small>{whereWorn(jersey)}</small>
      {onEdit && <button className="btn small ghost" onClick={onEdit}>{editLabel}</button>}
    </div>
  );
}

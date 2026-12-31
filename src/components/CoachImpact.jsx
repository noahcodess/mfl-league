// What a coach is good at and what each part does for his team: one row a rating, with the lighter piece being what his assistant adds.
import React from 'react';
import { COACH_RATINGS, withAssistant, coachStars } from '../data/coaches.js';
import { outOf10 } from '../lib/format.js';

export default function CoachImpact({ ratings = {}, assistant }) {
  const all = withAssistant(ratings, assistant?.ratings);
  return (
    <>
      <ul className="cimp">
        {COACH_RATINGS.map(([k, label, what]) => {
          const own = Number(ratings[k]) || 50, plus = Math.round(all[k] || own) - own;
          return (
            <li key={k}>
              <b>{label}</b><small>{what}</small>
              <i title={plus > 0 ? `${label}: his assistant helps here` : label}><u style={{ width: `${own}%` }} />{plus > 0 && <u className="plus" style={{ left: `${own}%`, width: `${plus}%` }} />}</i><em>{outOf10(own + Math.max(0, plus))}</em>
            </li>
          );
        })}
      </ul>
      {assistant && <p className="cimp-note"><i />His assistant, {assistant.name} ({coachStars(assistant.ratings)}★), helps wherever he's the better coach.</p>}
    </>
  );
}

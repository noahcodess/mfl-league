import React from 'react';
import PixelBar from './PixelBar.jsx';
import { SIGN_LINE, bidFeel } from '../lib/bidFeel.js';

// The two meters on every signing screen. Team: how much he likes your team. In re-signing talks each offer he turns down takes a piece of it, and at zero he
// walks (left: the bad offers he has in him, shown once he's used one or is down to two; max: what he started with). Offer: how close the money on screen is to what he'd sign for.
export const teamTone = (v) => (v >= 55 ? 'hot' : v >= 35 ? 'warm' : 'cold');
const TEAM_WORDS = [[85, 'All in'], [70, 'Wants to be here'], [55, 'Likes it here'], [42, 'On the fence'], [25, 'Looking around'], [1, 'Halfway out the door'], [0, 'Gone']];
const NEW_WORDS = [[85, 'Loves your team'], [70, 'Really likes you'], [55, 'Interested'], [42, 'Could go either way'], [25, 'Not sold on you'], [1, 'Doesn\'t want to come'], [0, 'Won\'t sign with you']];
export const teamWord = (v, joining) => (joining ? NEW_WORDS : TEAM_WORDS).find(([min]) => v >= min)[1];

export function TeamMeter({ value, left, max, joining }) {
  const note = left == null || (left > 2 && left >= (max ?? left)) ? null : left <= 0 ? 'Out of patience' : left === 1 ? 'One more bad offer and he walks away' : `${left} more bad offers and he walks away`;
  return <PixelBar label="Interest in team" value={value} word={teamWord(value ?? 0, joining)} tone={teamTone(value ?? 0)} note={note} />;
}

export function OfferMeter({ perYear, ask, label = 'Interest in offer' }) {
  const r = perYear / Math.max(1, ask), word = r >= 1.15 ? 'Loves it' : r >= 1 ? 'He\'d sign this' : r >= 0.93 ? 'So close' : r >= 0.85 ? 'He\'ll talk' : r >= 0.7 ? 'Too low' : 'Insulting';
  return <PixelBar label={label} value={Math.round(bidFeel(r))} word={word} tone={r >= 1 ? 'hot' : r >= 0.7 ? 'warm' : 'cold'} mark={{ at: SIGN_LINE, label: 'Signs here' }} />;
}

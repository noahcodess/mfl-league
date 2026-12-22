import React from 'react';

// How interested a player is, 0-100. The tick at 80 is where he signs. big: the signing screens' bar, with words over it.
export const SIGN_LINE = 80;
const WORDS = [[SIGN_LINE, 'He\'d sign this'], [SIGN_LINE * 0.85, 'Close'], [SIGN_LINE * 0.7, 'Listening'], [0, 'Not interested']];
export const interestWord = (v) => WORDS.find(([min]) => v >= min)[1];

export default function InterestMeter({ value, mine, big, word, line = 'Signs here' }) {
  const v = Math.max(0, Math.min(100, value ?? 0)), tone = v >= SIGN_LINE ? 'hot' : v >= SIGN_LINE * 0.7 ? 'warm' : 'cold';
  const bar = (
    <span className={`meter ${tone}${mine ? ' mine' : ''}${big ? ' big' : ''}`} title={big ? undefined : `${v}% interested${v >= SIGN_LINE ? ' (he would sign this)' : ''}`}>
      <span className="meter-fill" style={{ width: `${v}%` }} />
      <span className="meter-line" style={{ left: `${SIGN_LINE}%` }} />
    </span>
  );
  if (!big) return bar;
  return (
    <div className={`interest ${tone}`}>
      <div className="interest-top"><span>His interest in this offer</span><b>{word || interestWord(v)}</b></div>
      {bar}
      <small style={{ left: `${SIGN_LINE}%` }}>{line}</small>
    </div>
  );
}

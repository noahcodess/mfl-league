import React, { useEffect, useState } from 'react';
import { useSchedule, untilText, whenText } from '../data/schedule.js';
import { currentSeason } from '../data/teams.js';

// How long is left in this round of free agency, from the commissioner's calendar. With no date set, it just says who ends it.
export default function FaClock({ market }) {
  const rows = useSchedule(currentSeason()), [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const kind = market.over ? 'draft' : `fa_round_${market.round + 1}`, row = (rows || []).find((r) => r.kind === kind), left = row ? Date.parse(row.at) - now : null;
  if (!rows) return null;
  if (left == null || left <= 0) return market.over ? null : <p className="fclock"><span>{left == null ? 'The commissioner ends the round' : 'The round is ending'}</span></p>;
  return <p className="fclock" title={whenText(row.at)}><b className={left < 3600e3 ? 'soon' : ''}>{untilText(left)}</b><span>{market.over ? 'until draft night' : `left in round ${market.round + 1}${market.last_call ? '. Bot teams are done bidding' : ''}`}</span></p>;
}

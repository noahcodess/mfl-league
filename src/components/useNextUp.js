// The next thing on the commissioner's calendar for a Live tab stage, counting down every second:
// { label, left (ms), text ("2d 5h" or "Now"), when }, or null with nothing on the calendar.
import { useEffect, useState } from 'react';
import { useSchedule, untilText, whenText, SCHEDULE_EVENTS } from '../data/schedule.js';
import { currentSeason } from '../data/teams.js';
import { STAGES } from '../lib/liveStage.js';

const LABEL = Object.fromEntries(SCHEDULE_EVENTS);

export default function useNextUp(stage) {
  const rows = useSchedule(currentSeason()) || [], [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const target = rows.find((r) => r.kind === STAGES[stage].next) || rows.filter((r) => Date.parse(r.at) > now).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
  if (!target) return null;
  const left = Date.parse(target.at) - now;
  return { label: LABEL[target.kind] || target.label, left, text: left > 0 ? untilText(left) : 'Now', when: whenText(target.at) };
}

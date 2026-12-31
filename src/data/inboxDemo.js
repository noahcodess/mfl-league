// A made-up inbox for the demo (no database): one of most kinds, so every look can be seen.
import { getPlayers, getFreeAgents } from './players.js';

export function demoMail() {
  const mine = getPlayers('snm').sort((a, b) => b.stars - a.stars), fa = getFreeAgents().sort((a, b) => b.stars - a.stars)[0] || mine[0], ago = (h) => new Date(Date.now() - h * 36e5).toISOString(), [a, b, c] = mine;
  if (/noinbox/.test(window.location.search)) return [];
  const commish = /demo=commish/.test(window.location.search);
  const m = (id, h, kind, from, title, body, data = {}) => ({ id, kind, from, title, body, data, toCommish: commish && kind === 'number_request', at: ago(h) });
  return [
    !commish && m(15, 0.05, 'trade_sent', 'league', 'Offer sent', 'The Foxes have it. Their coach usually answers in 2 to 6 minutes. Other teams can\'t see it.', { trade: 3 }),
    !commish && m(14, 0.2, 'trade_offer', 'coach:crf', `What would it take to get ${b.name}?`, `I'll send you my Season 9 1st (No. 4 pick). I want ${b.position} ${b.name} (${b.stars}★).\n\nI know he's your guy. Tell me what's missing.`, { trade: 1 }),
    m(13, 0.8, 'fa', `agent:${fa.id}`, `${fa.name} has a better offer`, 'The Foxes just came in at 3 years, $330K a year. He likes theirs more than your 3 years, $315K a year. Can you do better?', { player: fa.id, team: 'tga' }),
    m(12, 3, 'trade_request', `player:${c.id}`, 'Coach, I want a trade', 'I need a fresh start somewhere else. I\'m on your block until you move me. If I\'m still here after 2 weeks of open trading, I\'m not suiting up, and I won\'t re-sign.', { player: c.id }),
    m(11, 5, 'week', 'staff:assistant', 'Week 5: we\'re at the Dragons', `We beat the Golems 24-17, so we're 3-1. Out this week: ${a.name} (hamstring strain, back in Week 7). The Dragons are 2-2. Kickoff is Sat, Jan 2 at 8:00 PM ET.`, { week: 5, team: 'crf' }),
    m(10, 9, 'injury', 'staff:trainer', `${a.name} is going to miss some time`, `${a.position} ${a.name}: hamstring strain, out 2 weeks.`, {}),
    commish && m(9, 10, 'number_request', 'coach:snm', `Can ${b.name} wear #11?`, 'He\'s #17 right now.', { request: 1, team: 'snm', player: b.id }),
    m(8, 26, 'trade_done', 'league', 'The Foxes and Golems made a trade', 'Golems get: the Foxes\' Season 9 2nd (No. 21 pick)\nFoxes get: DT Marcus Hale (3.5★)', { trade: 2, team: 'tga', other: 'flf' }),
    m(7, 30, 'drip_approved', 'staff:equipment', `${b.name} has his new gloves`, 'They\'re in his locker. He can change something else in 2 weeks.', { player: b.id }),
    m(5, 50, 'draft_class', 'staff:scout', 'The Season 9 draft class is here', '83 prospects. Some of them are a lot better than they look, so send your scouts out early.', { season: 9 }),
    m(4, 74, 'calendar', 'league', '2 new dates on the calendar', 'Trade deadline: Fri, Jan 8 at 9:00 PM ET\nCraft Bowl: Mon, Jan 18 at 8:00 PM ET', {}),
  ].filter(Boolean);
}

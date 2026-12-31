// Who a message is from: a player, his agent, another coach, one of the four people who work for you (each team has its own), the commissioner or the league. And where its button goes.
import { seeded } from './seed.js';
import { links } from './router.js';

const STAFF = {
  assistant: ['Assistant coach', ['Ray Dalton', 'Gus Moreno', 'Walt Briggs', 'Tony Vance', 'Eddie Marsh', 'Lou Santos', 'Hank Weller', 'Sam Ortiz']], trainer: ['Trainer', ['Doc Hollins', 'Marta Reyes', 'Phil Kessler', 'Jo Whitman', 'Nate Brooks', 'Dana Cole']],
  equipment: ['Equipment room', ['Big Mike', 'Curtis Lane', 'Benny Shaw', 'Rosa Diaz', 'Stu Parker', 'Otis Grant']], scout: ['Head scout', ['Frank Doyle', 'Vic Romano', 'Earl Jenkins', 'Carla Nunez', 'Bud Harmon', 'Leon Price']],
};
// Returns { type, id, name, role }. find: { player(id), team(id), coach(teamId) }.
export function senderOf(m, myTeam, find) {
  const [type, id] = [m.from.split(':')[0], m.from.split(':').slice(1).join(':')];
  if (type === 'player' || type === 'agent') { const p = find.player(id); return { type, id, player: p, name: p ? (type === 'agent' ? `${p.name}'s agent` : p.name) : type === 'agent' ? 'A player\'s agent' : 'One of your players', role: p && type === 'player' ? p.position : '' }; }
  if (type === 'coach') { const t = find.team(id), c = find.coach(id); return { type, id, team: t, coach: c, name: c?.name ? `Coach ${c.name}` : `${t?.nickname || 'Another'} coach`, role: t?.name || '' }; }
  if (type === 'staff') { const [role, names] = STAFF[id] || STAFF.assistant, seat = myTeam || 'mfl'; return { type, id, seat: `staff-${id}-${seat}`, name: names[seeded(`${id}-${seat}`)(names.length)], role }; }
  return { type: 'league', name: type === 'commish' ? 'The commissioner' : 'League office', role: '' };
}

export const mailTab = (m) => (m.toCommish || /_request$/.test(m.kind) && m.data.request && m.kind !== 'trade_request' ? 'office' : m.kind.startsWith('trade') && m.kind !== 'trade_request' ? 'trades'
  : ['trade_request', 'morale', 'fa', 'deal', 'resign', 'injury', 'birthday', 'award', 'record', 'draft', 'draft_class', 'welcome', 'week'].includes(m.kind) || /^(drip|number)_/.test(m.kind) ? 'team' : 'league');

// The one button under a message: [text, link], or null.
export function mailGo(m, commish) {
  const k = m.kind;
  if (k === 'trade_offer') return [commish ? 'See the offer' : 'Look at the offer', links.trades]; if (k === 'trade_block' || k === 'trade_window') return commish ? null : ['Go to trades', links.trades];
  if (k === 'fa') return m.data.player ? ['Go to your bids', links.myTab('fa')] : ['See free agents', links.freeAgents]; if (k === 'deal' && m.toCommish) return ['See the deals', links.deals];
  if (k === 'resign') return ['Start re-signing', links.contracts]; if (k === 'trade_request' && !m.toAll && !commish) return ['Find him a trade', links.trades];
  if (['week', 'kickoff', 'preseason', 'injury'].includes(k) && m.data.game) return ['Go to the game', links.game(m.data.game)]; if (['award', 'calendar', 'season'].includes(k)) return ['Go to Live', links.live];
  if ((k === 'draft' || k === 'draft_class') && !commish) return ['Open your draft tab', links.myTab('picks')]; if (k === 'schedule') return ['See the schedule', links.myTab('schedule')]; if (k === 'record') return ['See the records', links.history];
  if (k === 'data_issue' || k === 'auto_failed') return ['Go to the Desk', links.control]; if (k === 'coach_joined' && m.data.team) return ['See the team', links.team(m.data.team)]; if (k === 'welcome') return ['Go to My Team', links.home];
  return null;
}

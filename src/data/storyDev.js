// Dev only (?devstory=board|record|team|teamboard|mile|card): puts one League History graphic on an early snap of a demo game, so its
// look can be checked on every network (with ?devnet=) without waiting for one to come up naturally. Never on the site.
import { paceFor } from '../lib/pacing.js';

export const DEV_STORY = import.meta.env.DEV && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('devstory') : null;

export function devStory(plan, plays, ctx, sideOf, posOf) {
  if (!DEV_STORY || !ctx) return plan;
  const m = plays.findIndex((p, k) => k > 1 && ['run', 'pass'].includes(p.kind) && paceFor(p).T0 >= 5);
  if (m < 0) return plan;
  const out = plan.map((x) => ({ ...x, side: null, card: null })), cat = (k) => ctx.cats.find((c) => c.key === k);
  const who = (pos) => Object.keys(sideOf).find((id) => pos.includes(posOf[id])), wr = who(['WR']), rb = who(['RB']), lb = who(['LB', 'SS']);
  if (DEV_STORY === 'board') {
    const rows = [...(ctx.board.leaders?.[ctx.season]?.rush_yds || [])].slice(0, 5).map((r) => ({ ...r }));
    rows.splice(1, 0, { p: rb, v: Math.round((rows[0]?.v || 900) * 0.96), t: null }); rows.length = Math.min(rows.length, 5);
    out[m].side = { type: 'board', scope: 'season', cat: cat('rush_yds'), id: rb, side: sideOf[rb], rank: 2, season: ctx.season, live: true, rows };
  }
  if (DEV_STORY === 'record') { const prev = ctx.board.game?.rec_yds?.[0] || { p: wr, v: 190, s: 8 }; out[m].side = { type: 'record', scope: 'game', cat: cat('rec_yds'), id: wr, side: sideOf[wr], value: Number(prev.v) + 17, prev }; }
  const tm = ctx.teamof?.[wr], book = ctx.franchise?.[tm];
  if (DEV_STORY === 'team' && book) { const prev = book.career?.rec_yds?.[0] || { p: wr, v: 2400 }; out[m].side = { type: 'team', team: tm, scope: 'career', cat: cat('rec_yds'), id: wr, side: sideOf[wr], value: Number(prev.v) + 12, prev }; }
  if (DEV_STORY === 'teamboard' && book) {
    const rows = [...(book.career?.rec_yds || [])].slice(0, 5).map((r) => ({ ...r, t: tm })); if (!rows.some((r) => r.p === wr)) rows.splice(1, 1, { p: wr, v: Math.round((rows[0]?.v || 2000) * 0.93), t: tm });
    out[m].side = { type: 'board', scope: 'career', team: tm, cat: cat('rec_yds'), id: wr, side: sideOf[wr], rank: rows.findIndex((r) => r.p === wr) + 1, season: ctx.season, live: true, rows };
  }
  if (DEV_STORY === 'mile') out[m].side = { type: 'career', cat: cat('rec'), id: wr, side: sideOf[wr], rung: 1000, noun: 'CAREER RECEPTIONS', value: 1000, club: 0 };
  if (DEV_STORY === 'card') out[m].card = { type: 'card', milestone: true, side: sideOf[lb], id: lb, lines: ['100 CAREER TACKLES', 'CAREER MILESTONE'] };
  return out;
}

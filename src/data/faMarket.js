// The live free agent market while the bidding is on: what every free agent wants, every open bid, who's waiting for the next round, and
// who has signed. One shared copy checks the server every 15 seconds while a screen is using it.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { store } from './store.js';
import { loadLeague } from './loadLeague.js';
import { faOpen, faRound } from './freeAgency.js';
import { demoMarket } from './faMarketDemo.js';

let market = null, timer = null;
const subs = new Set(), tell = () => subs.forEach((f) => f((n) => n + 1));

export async function refreshMarket() {
  if (!faOpen()) return;
  if (DEMO) { market = tidy(demoMarket()); tell(); return; }
  const { data, error } = await db.rpc('fa_market'); if (error || !data) return;
  if (data.round !== faRound() || (market && data.signed.length !== market.signed.length)) await loadLeague();   // a round just ran: players have moved
  market = tidy(data); tell();
}
// Adds the easy-to-read parts: mine (this coach's open bids, where each one stands) and list helpers by player id. extra(id): when a late bid
// keeps this player open until (ms). shut(id): bidding on him has closed.
function tidy(m) {
  const mine = Object.entries(m.bids).flatMap(([id, bids]) => { const at = bids.findIndex((b) => b.mine); return at < 0 ? [] : [{ id, ...bids[at], rank: at + 1, of: bids.length, lead: bids[0] }]; });
  return { ...m, mine, waits: new Set(m.waiting), extra: (id) => Date.parse(m.overtime?.[id]) || 0, shut(id) { return !!m.ends_at && Date.now() >= Math.max(Date.parse(m.ends_at), this.extra(id)); }, over: m.round >= m.rounds };
}

// Null outside free agency and while it loads.
export function useFaMarket() {
  const [, bump] = useState(0), on = faOpen();
  useEffect(() => {
    if (!on) return undefined;
    const look = () => { if (!document.hidden) refreshMarket().catch(() => null); };
    subs.add(bump); look(); if (!timer && !DEMO) timer = setInterval(look, 15000); document.addEventListener('visibilitychange', look);
    return () => { subs.delete(bump); document.removeEventListener('visibilitychange', look); if (!subs.size) { clearInterval(timer); timer = null; } };
  }, [on]);
  return on ? market : null;
}
export const faPlayer = (id) => store.league.players.find((p) => p.id === id) || null;

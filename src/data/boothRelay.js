// The Broadcast Booth's long line: when it's open in a different browser (or on a different computer) from the game, the two talk through the league's server. Only the commissioner's
// login gets through, nothing is kept, and it stays quiet when nobody's on the other end.
import { db } from './supabase.js';
import { DEMO } from './demo.js';

export const RELAY = !DEMO || new URLSearchParams(window.location.search).has('demorelay');   // the dev demo has no server, unless a test pretends to be one
async function rpc(fn, args) { const { data, error } = await db.rpc(fn, args); if (error) throw new Error(error.message); return data; }

// The game's side: what's on screen (null when it closes), the player list and box score when they changed, and the last press it carried out.
export const boothAir = (game, state, extra = null, seen = null) => rpc('booth_air', { p_game: String(game), p_state: state, p_extra: extra, p_seen: seen });   // { n, cmds: [{ n, c }], desk (seconds since a booth checked in), extra }
// The booth's side. game: null for whatever's on.
export const boothDesk = (game, cmds, extraN) => rpc('booth_desk', { p_game: game == null ? null : String(game), p_cmds: cmds, p_extra_n: extraN });   // { state, age, extra_n, extra }

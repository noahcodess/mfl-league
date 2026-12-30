// First-time coaches: check the commissioner's one-time passcode, then make their password (the username comes with the passcode).
import { db } from './supabase.js';
import { DEMO } from './demo.js';

async function call(action, fields) {
  if (DEMO) return action === 'check' ? { coachName: 'Fins', teamId: 'lsc', teamName: 'Lush Cave Axolotls', username: 'coachfins' } : { username: 'coachfins' };
  const { data, error } = await db.functions.invoke('join-league', { body: { action, ...fields } });
  if (error) {
    let message = 'Couldn\'t reach the league. Check your internet and try again.';
    try { message = (await error.context.json()).error || message; } catch { /* keep the default */ }
    throw new Error(message);
  }
  return data;
}

export const checkPasscode = (code) => call('check', { code });
export const joinLeague = (code, password) => call('join', { code, password });

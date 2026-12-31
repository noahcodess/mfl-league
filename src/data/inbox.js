// The inbox. One shared copy for the bell and the page, checked every 30 seconds. A message is new until you open it or mark everything read. Left out: the broken-record spam from before the redo, and copies of other teams' offers the commissioner used to get.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { demoMail } from './inboxDemo.js';

let box = { mail: null, lastRead: 0, opened: new Set() }, who = null, timer = null;
const subs = new Set(), tell = () => subs.forEach((f) => f((n) => n + 1));
const toMail = (m) => ({ id: m.id, kind: m.kind, title: m.title, body: m.body || '', data: m.data || {}, from: m.data?.from || 'league', toCommish: m.to_commish, toAll: m.to_all, at: m.created_at });

async function load() {
  const user = who; if (!user) return;
  if (DEMO) { if (!box.mail) { box = { ...box, mail: demoMail(), lastRead: 5 }; tell(); } return; }
  const [mail, read, opened] = await Promise.all([
    db.from('inbox').select('*').or('kind.neq.record,data->>from.not.is.null').order('created_at', { ascending: false }).order('id', { ascending: false }).limit(100),
    db.from('inbox_reads').select('last_read_id').eq('user_id', user).maybeSingle(),
    db.from('inbox_opened').select('mail_id').eq('user_id', user).order('mail_id', { ascending: false }).limit(300),
  ]);
  if (user !== who || mail.error) return;
  box = { mail: mail.data.map(toMail).filter((m) => !(m.kind === 'trade_offer' && m.toCommish && !m.data.answer)), lastRead: Math.max(box.lastRead, read.data?.last_read_id || 0), opened: new Set([...box.opened, ...(opened.data || []).map((x) => x.mail_id)]) }; tell();
}
export const refreshInbox = () => load().catch(() => null);
export const isNew = (m) => m.id > box.lastRead && !box.opened.has(m.id);

export function openMail(m) { if (!isNew(m)) return; box.opened.add(m.id); tell(); if (!DEMO) db.rpc('inbox_open', { p_id: m.id }).then(() => null, () => null); }
export function readAll() { const top = Math.max(0, ...(box.mail || []).map((m) => m.id)); if (!top) return; box = { ...box, lastRead: Math.max(top, box.lastRead) }; tell(); if (!DEMO) db.rpc('inbox_mark_read', { p_last: top }).then(() => null, () => null); }

// { mail (newest first, null while it loads), unread }.
export function useInbox(userId) {
  const [, bump] = useState(0);
  useEffect(() => {
    if (!userId) return undefined;
    if (who !== userId) { who = userId; box = { mail: null, lastRead: 0, opened: new Set() }; }
    subs.add(bump); refreshInbox(); if (!timer) timer = setInterval(() => { if (!document.hidden) refreshInbox(); }, 30000);
    return () => { subs.delete(bump); if (!subs.size) { clearInterval(timer); timer = null; } };
  }, [userId]);
  return { mail: userId ? box.mail : null, unread: userId ? (box.mail || []).filter(isNew).length : 0 };
}

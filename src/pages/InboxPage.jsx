// The inbox, laid out like real mail: an envelope that opens when you walk in, Poppy the mail pigeon (awake while something's unread), your messages on the left and the open one on the right. On a phone a message takes the whole screen.
import React, { useEffect, useMemo, useState } from 'react';
import PixelArt from '../components/PixelArt.jsx';
import MailFace from '../components/MailFace.jsx';
import MailLetter from '../components/MailLetter.jsx';
import { useInbox, isNew, openMail, readAll } from '../data/inbox.js';
import { useCoaches } from '../data/coaches.js';
import { getAllPlayers } from '../data/players.js';
import { getTeam } from '../data/teams.js';
import { senderOf, mailTab } from '../lib/mailSender.js';
import { envelope, pigeon, arrowLeft } from '../lib/pixelMail.js';
import { links } from '../lib/router.js';

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ago = (iso) => { const m = Math.max(0, (Date.now() - Date.parse(iso)) / 6e4); return m < 1 ? 'Now' : m < 60 ? `${Math.floor(m)}m` : m < 1440 ? `${Math.floor(m / 60)}h` : m < 1440 * 6 ? `${Math.floor(m / 1440)}d` : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

function Envelope({ sealed }) {   // opens once when you arrive. Tap it to do it again
  const [n, setN] = useState(0), [k, setK] = useState(still() ? 1 : 0);
  useEffect(() => { if (still()) return undefined; const t0 = performance.now() + (n ? 0 : 280); let id; const tick = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / 720)); setK(Math.round(p * 14) / 14); if (p < 1) id = requestAnimationFrame(tick); }; setK(0); id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id); }, [n]);
  return <button type="button" className="ibx-env" onClick={() => setN(n + 1)} aria-label="Open the envelope again"><PixelArt art={envelope(k, sealed)} size={3} /></button>;
}

export default function InboxPage({ viewer }) {
  const { mail, unread } = useInbox(viewer?.user_id), [tab, setTab] = useState('all'), [open, setOpen] = useState(null), coaches = useCoaches(), commish = viewer?.role !== 'coach', myTeam = viewer?.team_id ? getTeam(viewer.team_id) : null;
  const byId = useMemo(() => Object.fromEntries(getAllPlayers().map((p) => [p.id, p])), [mail]), find = { player: (id) => byId[id], team: getTeam, coach: (t) => coaches?.[t] }, from = (m) => senderOf(m, viewer?.team_id, find);
  const all = mail || [], count = (t) => all.filter((m) => isNew(m) && mailTab(m) === t).length, tabs = [['all', 'All', 0], ['trades', 'Trades', count('trades')], ['team', commish ? 'Players' : 'My team', count('team')], ['league', 'League', count('league')], commish && ['office', 'For you', count('office')]].filter(Boolean);
  const list = all.filter((m) => tab === 'all' || mailTab(m) === tab), wide = window.innerWidth > 860, m = list.find((x) => x.id === open) || (wide ? list[0] : null);
  useEffect(() => { if (!m) return undefined; const t = setTimeout(() => openMail(m), open === m.id ? 0 : 2500); return () => clearTimeout(t); }, [open, m?.id]);   // the one already showing counts as read after a moment
  const pick = (x) => { setOpen(x.id); if (!wide) window.scrollTo(0, 0); };
  return (
    <div className={`ibx${open && m ? ' reading' : ''}`} style={{ '--tc': myTeam?.color || 'var(--brand)' }}>
      <header className="ibx-top">
        <button type="button" className="ibx-back" onClick={() => (window.history.length > 1 ? window.history.back() : window.location.assign(links.home))} aria-label="Back"><PixelArt art={arrowLeft} size={3} /></button>
        <Envelope sealed={unread > 0} />
        <div><h1>Inbox</h1><p>{!mail ? 'Getting your mail...' : unread ? `${unread} new` : 'You\'re all caught up'}</p></div>
        <span className={`ibx-bird${unread ? '' : ' asleep'}`} title={unread ? 'Poppy has mail for you' : 'Shh. Poppy is asleep'}>{!unread && <i aria-hidden="true">z</i>}<PixelArt art={pigeon(!unread)} size={3} /></span>
        {unread > 0 && <button type="button" className="ibx-all" onClick={readAll}>Mark all as read</button>}
      </header>
      <div className="ibx-tabs" role="tablist">{tabs.map(([k, label, n]) => <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => { setTab(k); setOpen(null); }}>{label}{n > 0 && <em>{n}</em>}</button>)}</div>
      {mail && (list.length === 0 ? <div className="ibx-none"><PixelArt art={pigeon(true)} size={6} /><p>{tab === 'all' ? 'No mail yet. Poppy will wake up when somebody writes you.' : 'Nothing here right now.'}</p></div> : (
        <div className="ibx-box">
          <ul>{list.map((x) => { const w = from(x); return (
            <li key={x.id}><button type="button" className={`${isNew(x) ? 'new' : ''}${m?.id === x.id ? ' on' : ''}`} onClick={() => pick(x)}>
              <MailFace who={w} myTeam={myTeam} /><span><small>{w.name}<time>{ago(x.at)}</time></small><b>{x.title}</b><i>{x.body.replace(/\n+/g, ' ')}</i></span>
            </button></li>); })}</ul>
          <section aria-live="polite">{m && <MailLetter key={m.id} m={m} who={from(m)} myTeam={myTeam} commish={commish} player={byId[m.data.player || (m.from.startsWith('player:') && m.from.slice(7))]} onBack={() => setOpen(null)} />}</section>
        </div>
      ))}
    </div>
  );
}

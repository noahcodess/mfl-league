import React, { useEffect } from 'react';
import { useInbox, MAIL_ICON } from '../data/inbox.js';
import ConfirmButton from '../components/ConfirmButton.jsx';
import { decideNumber } from '../data/coaches.js';
import DripRequestPreview from '../components/DripRequestPreview.jsx';
import { decideDrip } from '../data/drip.js';
import { links } from '../lib/router.js';
import TeamBadge from '../components/TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { shortDate } from '../lib/format.js';

// Your inbox: trade offers and answers, trade block alerts, league news, broken league records (with the team's logo). The commissioner also gets every coach edit (View coach)
// and drip and number change requests (Accept / Decline, with before and after pictures).
export default function InboxPage({ viewer }) {
  const { mail, lastRead, markAllRead } = useInbox(viewer?.user_id);
  useEffect(() => {
    if (!mail.length) return undefined;
    const t = setTimeout(markAllRead, 1500);
    return () => clearTimeout(t);
  }, [mail.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="inbox-page">
      <div className="page-head"><h1>Inbox</h1></div>
      {!mail.length && <p className="dim">Nothing here yet. Trade offers, trade block alerts and league news show up here.</p>}
      <ul className="mail">
        {mail.map((m) => (
          <li key={m.id} className={m.id > lastRead ? 'new' : ''}>
            {m.kind === 'record' && getTeam(m.data?.team) ? <span className="mail-icon mail-logo"><TeamBadge team={getTeam(m.data.team)} size="md" /><i aria-hidden="true">🏅</i></span>
              : <span className="mail-icon">{MAIL_ICON[m.kind] || '📨'}</span>}
            <div className="mail-body">
              <b>{m.title}</b>
              {m.body && <p>{m.body}</p>}
              {m.kind === 'drip_request' && m.data?.after && <DripRequestPreview data={m.data} />}
              <small className="dim">{shortDate(m.createdAt)}{m.toCommish ? ' · commissioner notice' : ''}</small>
            </div>
            {m.kind.startsWith('trade') && <a className="btn small ghost" href={links.trades}>Open trades</a>}
            {m.kind === 'record' && <a className="btn small ghost" href={links.history}>📜 History</a>}
            {m.kind === 'coach_edit' && m.data?.team && <a className="btn small ghost" href={links.team(m.data.team)}>View coach</a>}
            {m.kind === 'drip_request' && m.data?.request && (
              <span className="mail-btns">
                <ConfirmButton className="btn small good" label="Accept" title={`Accept this ${String(m.data.item).toLowerCase()} change?`} yes="Accept" text="It goes on right away, and he waits 2 weeks before his next change." onConfirm={() => decideDrip(m.data.request, true)} />
                <ConfirmButton className="btn small ghost" label="Decline" title="Decline this drip change?" yes="Decline" onConfirm={() => decideDrip(m.data.request, false)} />
              </span>
            )}
            {m.kind === 'number_request' && m.data?.request && (
              <span className="mail-btns">
                <ConfirmButton className="btn small good" label="Approve" title="Approve this number change?" yes="Approve" onConfirm={() => decideNumber(m.data.request, true)} />
                <ConfirmButton className="btn small ghost" label="Deny" title="Deny this number change?" yes="Deny" onConfirm={() => decideNumber(m.data.request, false)} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

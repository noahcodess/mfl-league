// One open message, like a letter on paper: who it's from, what they wrote, their name at the bottom, and the button for whatever they want. The commissioner answers drip and number requests right here.
import React, { useState } from 'react';
import MailFace from './MailFace.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import DripRequestPreview from './DripRequestPreview.jsx';
import { decideNumber } from '../data/coaches.js';
import { decideDrip } from '../data/drip.js';
import { refreshInbox } from '../data/inbox.js';
import { mailGo } from '../lib/mailSender.js';
import { openPlayerCard } from '../lib/playerCard.js';

const when = (iso) => new Date(iso).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function MailLetter({ m, who, myTeam, commish, player, onBack }) {
  const [said, setSaid] = useState(null), go = mailGo(m, commish), ask = m.data.request && { drip_request: decideDrip, number_request: decideNumber }[m.kind];
  const answer = (yes) => async () => { await ask(m.data.request, yes); setSaid(yes ? 'You said yes.' : 'You said no.'); refreshInbox(); };
  return (
    <article className="ltr">
      <header>
        <button type="button" className="ltr-back" onClick={onBack}>Back</button>
        <MailFace who={who} myTeam={myTeam} size={64} />
        <div><b>{who.name}</b><small>{[who.role, when(m.at)].filter(Boolean).join(', ')}</small></div>
      </header>
      <h2>{m.title}</h2>
      {m.body.split('\n\n').map((p, i) => <p key={i}>{p}</p>)}
      {m.kind === 'drip_request' && m.data.after && <DripRequestPreview data={m.data} />}
      {who.type !== 'league' && <p className="ltr-sign">{who.name}</p>}
      <footer>
        {ask && (said ? <p className="ltr-said">{said}</p> : <>
          <ConfirmButton className="ltr-go" label="Yes" title="Say yes to this?" tone="go" yes="Yes" text="It goes on right away, and his coach hears about it." onConfirm={answer(true)} />
          <ConfirmButton className="ltr-no" label="No" title="Say no to this?" yes="Say no" text="His coach hears about it." onConfirm={answer(false)} />
        </>)}
        {go && <a className="ltr-go" href={go[1]}>{go[0]}</a>}
        {player && <button type="button" className={go || ask ? 'ltr-no' : 'ltr-go'} onClick={() => openPlayerCard(player)}>See {player.name}</button>}
      </footer>
    </article>
  );
}

// The Commissioner's Desk → Trades: whether trading is open, signings waiting for his OK, every open trade, and the players who asked out. During re-signing
// and free agency the signings go on top.
import React, { useState } from 'react';
import { OfficePanel, OfficeChoice } from './OfficeKit.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import CommishTrades from './CommishTrades.jsx';
import CommishRequests from './CommishRequests.jsx';
import DealInbox from './DealInbox.jsx';
import { useNegotiations } from '../data/negotiations.js';
import { useTradeMarks, setTradeWindow } from '../data/trades.js';
import { deskSeason } from '../lib/deskSeason.js';
import { links } from '../lib/router.js';

const MODES = [['auto', 'By the dates'], ['open', 'Always open'], ['closed', 'Closed']];

function TradeWindow({ canControl }) {
  const [version, setVersion] = useState(0), [pick, setPick] = useState(null), marks = useTradeMarks(version), now = pick || marks.mode || 'auto', changed = pick && pick !== marks.mode, name = MODES.find(([m]) => m === now)?.[1];
  return (
    <section className="ofc-panel dk-window"><div className="ofc-body">
      <div className={`ofc-state${marks.open ? ' done' : ''}`}><i /><b>Trading is {marks.open ? 'open' : 'closed'}</b></div>
      <OfficeChoice label="Trading" value={now} options={MODES} disabled={!canControl} onChange={setPick} />
      {changed && <ConfirmButton className="ofc-main" label="Save" title={`Set trading to "${name}"?`} yes="Save" text={now === 'auto' ? 'Trading opens after re-signing (or on your Trades open date) and closes at the trade deadline.' : 'Every coach gets a notice.'}
        onConfirm={async () => { await setTradeWindow(pick); setPick(null); setVersion((v) => v + 1); }} />}
      <a className="dk-link" href={links.desk('dates')}>Change the dates</a>
    </div></section>
  );
}

export default function DeskTrades({ canControl, reload, viewerKey }) {
  const [version, setVersion] = useState(0), deals = useNegotiations(viewerKey, version);
  const { signings } = deskSeason(), inbox = <DealInbox negotiations={deals} canControl={canControl} onDone={async () => { setVersion((v) => v + 1); await reload(); }} />;
  return (
    <div className="dk-trades">
      <TradeWindow canControl={canControl} />
      <div className="dk-stack">
        {signings && inbox}
        <OfficePanel title="Trades"><CommishTrades canControl={canControl} /></OfficePanel>
      </div>
      <div className="dk-stack">
        {!signings && inbox}
        <CommishRequests canControl={canControl} />
      </div>
    </div>
  );
}

import React from 'react';
import { PixelKey } from './KeyPlayOverlay.jsx';

// Coaching room, middle: key plays. Says if they're on for this game (and turns them back on), shows the last call, and a
// practice button for the commissioner. st: from KeyPlayWatch ({ live, off, misses, opt, last }).
export default function KeyPlayPanel({ st = {}, last, canTest, onTest }) {
  const paused = st.misses >= 2, off = st.live && (st.off || paused), call = last || st.last;
  return (
    <section className="cr-card cr-keyplay">
      <header><b>🔑 Key plays</b>{canTest && <button className="btn small ghost" onClick={onTest}>▶ Practice one</button>}</header>
      <div className={`kpp-wait${off ? ' off' : ''}`}>
        <PixelKey className="kpp-key" />
        {off ? <><p><b>{st.off ? 'Key plays are off for this game.' : 'You missed two in a row, so the bot is calling them.'}</b></p><button className="btn small" onClick={() => st.opt(false)}>Turn them back on</button></>
          : <p><b>Waiting for a key play.</b> You get 10 plays and the whole play clock (24 seconds) to pick one. If it hits 0, it's a delay of game. You can be anywhere on the site: a bar pops up at the top.</p>}
      </div>
      {call && <p className="kpp-last">Last call: <b>{call.name}</b> <span className="dim">({call.moment})</span></p>}
      {st.live && !off && <button className="link-btn" onClick={() => st.opt(true)}>No key plays this game</button>}
    </section>
  );
}

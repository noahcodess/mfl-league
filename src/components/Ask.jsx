// Every question the site asks in a pop-up: what's about to happen in plain words, a picture of who it's about when there is one (AskArt), and the answers on one joined bar along the
// bottom, like the tab bars. tone: 'go' (green, something starts), 'bad' (red, something is lost for good) or plain (the team's color, amber in the commissioner's windows).
// children: the words. more: a node for the right side of the bar instead of the yes button. no={null}: only one answer. Enter answers yes, except on a red one, where it lands on the no button. onClose: Escape, a click outside and the no button.
import React, { useEffect, useId, useRef } from 'react';
import Modal from './Modal.jsx';

export default function Ask({ title, art, tone = '', yes = 'Yes', no = 'Cancel', onYes, onNo, onClose, busy = false, busyText = 'One second...', err, more, wide = false, off = false, tc, children }) {
  const main = useRef(null), safe = useRef(null), id = useId(), back = onNo || onClose;
  useEffect(() => { if (!document.activeElement?.closest?.('.ask')) (tone === 'bad' ? safe : main).current?.focus({ preventScroll: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal onClose={() => !busy && onClose?.()} className={`ask ${tone}${wide ? ' wide' : ''}`} style={tc ? { '--tc': tc } : undefined} labelledBy={id}>
      {art}
      <div className="ask-say"><h2 id={id}>{title}</h2>{children}{err && <p className="ask-err" role="alert">{err}</p>}</div>
      <div className="ask-bar">
        {no && <button type="button" ref={safe} disabled={busy} onClick={back}>{no}</button>}
        {more || <button type="button" ref={main} className="ask-yes" disabled={busy || off} onClick={onYes}>{busy ? busyText : yes}</button>}
      </div>
    </Modal>
  );
}

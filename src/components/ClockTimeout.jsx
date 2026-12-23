import React, { useState } from 'react';
import Modal from './Modal.jsx';
import CheckLine from './CheckLine.jsx';
import { getTeam } from '../data/teams.js';
import { toSlots } from '../data/gameState.js';

const PREF = 'mfl-timeout-ask';
const readAsk = () => { try { return localStorage.getItem(PREF) !== 'no'; } catch { return true; } };
const saveAsk = (on) => { try { localStorage.setItem(PREF, on ? 'yes' : 'no'); } catch { /* private mode: ask again next time */ } };

// Coaching room: the timeout button, a minimal stopwatch. Hover shows a T; tapping it shakes and flashes TIMEOUT for about
// 2 seconds. It asks "are you sure?" first, unless the coach ticked "don't ask me again" (saved in this browser, and can be
// switched back on). A timeout stops the game clock for everyone.
export default function ClockTimeout({ st, side, onTimeout }) {
  const [ask, setAsk] = useState(readAsk), [confirm, setConfirm] = useState(false), [dontAsk, setDontAsk] = useState(false);
  const [called, setCalled] = useState(0), [err, setErr] = useState('');
  const left = st?.[`${side}_timeouts`] ?? 3, live = st?.status === 'live';
  const recent = st?.last_timeout && st.last_timeout_at && Date.now() - Date.parse(st.last_timeout_at) < 8000;
  const why = !live ? 'Available once the game starts.' : left <= 0 ? `No timeouts left this ${st?.quarter >= 5 ? 'overtime' : 'half'}.` : '';
  const fire = async () => {
    setErr('');
    try { await onTimeout(); setCalled((n) => n + 1); setTimeout(() => setCalled(0), 2000); } catch (e) { setErr(e.message); }
  };
  const tap = () => { if (why) return; if (ask) { setDontAsk(false); setConfirm(true); } else fire(); };
  const yes = () => { if (dontAsk) { saveAsk(false); setAsk(false); } setConfirm(false); fire(); };
  const period = st?.quarter >= 5 ? 'overtime' : 'half', team = recent && getTeam(st.last_timeout);
  return (
    <section className="crt">
      <h2>Timeouts</h2>
      <button key={called} type="button" className={`sw${called ? ' called' : ''}${st?.clock_running ? ' run' : ''}`} disabled={!!why} onClick={tap} aria-label="Call timeout">
        <span className="sw-crown" /><span className="sw-face"><i className="sw-hand" /><b className="sw-t">T</b><b className="sw-word">Timeout</b></span>
      </button>
      <span className="crt-pips" aria-hidden="true">{toSlots(st?.quarter).map((i) => <i key={i} className={i < left ? 'on' : ''} />)}</span>
      <p>{team ? `Timeout, ${team.name}` : why || `${left} left this ${period}`}</p>
      {!ask && <button type="button" className="mt-link" onClick={() => { saveAsk(true); setAsk(true); }}>Ask me first again</button>}
      {err && <p className="bad">{err}</p>}
      {confirm && (
        <Modal onClose={() => setConfirm(false)} className="cr-ask">
          <h2>Call a timeout?</h2>
          <p>The clock stops right away for everyone.</p>
          <CheckLine checked={dontAsk} onChange={setDontAsk}>Don't ask me again</CheckLine>
          <div><button type="button" className="cr-no" onClick={() => setConfirm(false)}>Cancel</button><button type="button" className="mt-go" onClick={yes}>Call timeout</button></div>
        </Modal>
      )}
    </section>
  );
}

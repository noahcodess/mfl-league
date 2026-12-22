import React, { useEffect, useRef, useState } from 'react';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';

const Fit = ({ v }) => <span className={`fit ${v >= 70 ? 'hot' : v >= 45 ? 'warm' : 'cold'}`} aria-label={`${v}% fit`}><i><u style={{ width: `${v}%` }} /></i><b>{v}</b></span>;

// Roster → Special teams: who returns punts and kickoffs. The coach opens the list and picks from his 10 best fits; everyone else just sees who it is.
// ret: from useReturner. The list works with the arrow keys, Enter and Escape too.
export default function ReturnerPick({ team, ret, canPick }) {
  const [open, setOpen] = useState(false), [at, setAt] = useState(0), [err, setErr] = useState(''), box = useRef(null), cur = ret.current;
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away); return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  const pick = async (id) => { setErr(''); setOpen(false); try { await ret.save(id); } catch (e) { setErr(e.message); } };
  const show = () => { setAt(Math.max(0, ret.options.findIndex((o) => o.player.id === cur?.player.id))); setOpen(!open); };
  const keys = (e) => {
    if (!open) return;
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setAt((n) => (n + (e.key === 'ArrowDown' ? 1 : -1) + ret.options.length) % ret.options.length); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(ret.options[at].player.id); }
  };
  const face = ({ player: p, fit }) => <><Headshot player={p} team={team} size={64} /><span className="rp-who"><b>{p.name}</b><small>{p.position}<StarRating value={p.stars} peak={p.peakStars} /></small></span><Fit v={fit} /></>;
  return (
    <div className={`rp${open ? ' open' : ''}`} ref={box} onKeyDown={keys}>
      <div className="rp-head"><h3>Returner</h3><small>Punts and kickoffs</small></div>
      {cur ? <button type="button" className="rp-now" disabled={!canPick} aria-haspopup="listbox" aria-expanded={open} onClick={show}>{face(cur)}{canPick && <i className="rp-arrow" aria-hidden="true" />}</button> : <p className="mt-none">Nobody can return kicks right now.</p>}
      {open && (
        <div className="rp-list" role="listbox" aria-label="Pick your returner">
          <div className="rp-cols"><span>Your 10 best</span><span>Fit</span></div>
          {ret.options.map((o, i) => <button key={o.player.id} type="button" role="option" aria-selected={o.player.id === cur?.player.id} className={`${i === at ? 'at' : ''}${o.player.id === cur?.player.id ? ' on' : ''}`} style={{ '--i': i }} onPointerEnter={() => setAt(i)} onClick={() => pick(o.player.id)}>{face(o)}</button>)}
          {ret.picked && <button type="button" className="rp-auto" onClick={() => pick(null)}>Let the coaches decide</button>}
        </div>
      )}
      {err && <p className="form-error">{err}</p>}
    </div>
  );
}

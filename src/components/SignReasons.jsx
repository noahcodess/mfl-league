import React from 'react';

// Why he feels the way he does about the team, what he wants this time, and what moves his price. It folds away once talks start (tap to open it again).
// why: [{ text, good }], want: { label, note }, prices: [{ text, pct }].
export default function SignReasons({ why = [], want, prices = [], open, onToggle }) {
  return (
    <section className={`why${open ? ' open' : ''}`}>
      <button type="button" className="why-tap" aria-expanded={open} onClick={onToggle}>What he's thinking</button>
      <div className="why-fold"><div>
        <ul>{why.map((w) => <li key={w.text} className={w.good ? 'good' : 'bad'}>{w.text}</li>)}</ul>
        {want && <p><b>{want.label}.</b> {want.note}</p>}
        {prices.length > 0 && <ul className="why-price" aria-label="What moves his price">{prices.map((x) => <li key={x.text}><b className={x.pct > 0 ? 'up' : 'down'}>{x.pct > 0 ? '+' : '−'}{Math.abs(x.pct)}%</b>{x.text}</li>)}</ul>}
      </div></div>
    </section>
  );
}

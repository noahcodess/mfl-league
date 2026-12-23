import React, { useState } from 'react';
import { mainReason, priceLine, wantLine } from '../lib/signWords.js';

// What he's thinking: one short line with the thing that matters most. It always starts closed; tap it for the rest (a few more reasons, what
// he wants, and why his price is what it is). why: [{ text, good }], want: a sentence, prices: [{ text, pct }], ask and fair: a year. rule: one last line.
export default function SignReasons({ why = [], value, want, prices = [], ask, fair, rule }) {
  const [open, setOpen] = useState(false), main = mainReason(why, value), rest = why.filter((w) => w.text !== main).slice(0, 3), said = [main, ...rest.map((w) => w.text)], cost = priceLine(ask, fair, prices.filter((x) => !said.includes(x.text)));
  const hope = wantLine(want, said, ask, fair), more = rest.length > 0 || hope || cost || rule;
  if (!more) return <p className="why-line">{main}</p>;
  return (
    <section className={`why${open ? ' open' : ''}`}>
      <button type="button" className="why-tap" aria-expanded={open} onClick={() => setOpen(!open)}><span>{main}</span><small>{open ? 'Less' : 'More'}</small></button>
      <div className="why-fold"><div>
        {rest.length > 0 && <ul>{rest.map((w) => <li key={w.text} className={w.good ? 'good' : 'bad'}>{w.text}</li>)}</ul>}
        {hope && <p>{hope}</p>}
        {cost && <p>{cost}</p>}
        {rule && <p>{rule}</p>}
      </div></div>
    </section>
  );
}

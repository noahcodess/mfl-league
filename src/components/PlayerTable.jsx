import React, { useMemo, useState } from 'react';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import { heightLabel } from '../lib/format.js';

// A compact, sortable list of players (draft board, free agents): one clean row each instead of big cards.
// sub(p) gives the small line under the name; tags(p) gives badges on the right; potentials shows POT when known.
// Starting order: ranks (id -> number, the draft board) if given; otherwise best rating first. shuffle (free agents): players with the same
// rating are mixed up each visit, so the order never hints at who's secretly good. extra: more columns [{ key, label, sort, cell, cls }]. size: height and weight. jersey: the team he's drawn in, or jersey(p). Tap a column to sort by it, and again to go back.
const SORTS = {
  stars: (a, b) => b.stars - a.stars || a.age - b.age,
  age: (a, b) => a.age - b.age || b.stars - a.stars,
  name: (a, b) => a.name.localeCompare(b.name),
  pos: (a, b) => a.position.localeCompare(b.position) || b.stars - a.stars,
};

export default function PlayerTable({ players, jersey, onOpen, sub, tags, potentials, ranks = null, shuffle = false, first = 40, extra = [], size = true }) {
  const [sort, setSort] = useState('start');
  const [limit, setLimit] = useState(first);
  const [salt] = useState(() => Math.random().toString(36).slice(2));
  const mix = useMemo(() => {
    const key = (id) => {   // FNV-1a, then a full avalanche so every visit's order is really different
      let h = 2166136261; for (const c of `${salt}${id}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
      h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return h >>> 0;
    };
    return (a, b) => key(a.id) - key(b.id);
  }, [salt]);
  const seesPot = potentials && players.some((p) => potentials[p.id] != null);
  const bySort = sort === 'pot' ? (a, b) => (potentials[b.id] ?? 0) - (potentials[a.id] ?? 0) || b.stars - a.stars
    : sort === 'start' ? (ranks ? (a, b) => (ranks[a.id] ?? 999) - (ranks[b.id] ?? 999) : shuffle ? (a, b) => b.stars - a.stars || mix(a, b) : SORTS.stars) : SORTS[sort] || extra.find((x) => x.key === sort).sort;
  const rows = [...players].sort(bySort);
  const th = (key, label, cls = '') => <th className={`${cls}${sort === key ? ' sorted' : ''}`} aria-sort={sort === key ? 'descending' : undefined}><button type="button" onClick={() => setSort(sort === key ? 'start' : key)}>{label}</button></th>;
  return (
    <div className="ptable-wrap">
      <table className="ptable">
        <thead><tr>
          {ranks && <th className="rank"><button type="button" onClick={() => setSort('start')} title="Draft board order">#</button></th>}
          {th('name', 'Player')}{th('pos', 'Position')}{th('age', 'Age', 'hide-sm')}
          {size && <th className="hide-sm">Size</th>}{th('stars', 'Rating')}{extra.map((x) => <React.Fragment key={x.key}>{th(x.key, x.label, x.cls)}</React.Fragment>)}{seesPot && th('pot', 'Potential', 'hide-sm')}{tags && <th aria-label="Actions" />}
        </tr></thead>
        <tbody>
          {rows.slice(0, limit).map((p) => (
            <tr key={p.id} onClick={() => onOpen(p)}>
              {ranks && <td className="rank">{ranks[p.id] ?? ''}</td>}
              <td><div className="who-cell"><Headshot player={p} team={typeof jersey === 'function' ? jersey(p) : jersey} size={64} /><span><b>{p.name}</b><small className="only-sm">{p.position}, age {p.age}</small>{sub?.(p) && <small>{sub(p)}</small>}</span></div></td>
              <td className="pos-cell">{p.position}</td>
              <td className="hide-sm">{p.age}</td>
              {size && <td className="hide-sm size">{heightLabel(p.height)}{p.weight ? `, ${p.weight} lbs` : ''}</td>}
              <td><StarRating value={p.stars} peak={p.peakStars} /></td>
              {extra.map((x) => <td key={x.key} className={x.cls}>{x.cell(p)}</td>)}
              {seesPot && <td className="hide-sm">{potentials[p.id] != null ? <StarRating value={potentials[p.id]} /> : ''}</td>}
              {tags && <td><div className="tags">{tags(p)}</div></td>}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > limit && <button type="button" className="show-more" onClick={() => setLimit(rows.length)}>Show all {rows.length}</button>}
    </div>
  );
}

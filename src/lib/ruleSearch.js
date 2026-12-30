// The Rulebook's smart search. It works out what somebody means (ruleTopics), so "age" finds birthdays, growth and retirement before it finds sentences that only have the word in them.
// searchRules(book, query) gives { about: [hits], also: [hits], words: [what to highlight], fixed }. A hit: { tab, label, icon, title, n, text or penalty, score }.
import { TOPICS, FILLER } from './ruleTopics.js';

const clean = (s) => s.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9$%★.-]+/g, ' ').trim();
const stem = (w) => (w.length > 4 ? w.replace(/(ies)$/, 'y').replace(/([^s])s$/, '$1') : w.length > 3 ? w.replace(/([^s])s$/, '$1') : w);
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const starts = (w) => new RegExp(`(^|[^a-z0-9])${esc(stem(w))}`, 'i');   // whole words that start with it: "age" finds "ages", never "average" or "manage"
const whole = (w) => new RegExp(`(^|[^a-z0-9])${esc(stem(w))}(e?s|d|ed|ing)?(?![a-z0-9])`, 'i');

// One letter off ("retirment", "overtme")?
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1 || a === b) return a === b; let i = 0; while (i < a.length && a[i] === b[i]) i += 1;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
const flat = (book) => book.flatMap((g) => g.sections.flatMap((s, i) => (s.rules || []).map((text, j) => ({ tab: g.key, label: g.label, icon: s.icon, title: s.title, sec: i + 1, n: `${i + 1}.${j + 1}`, text, say: text }))
  .concat((s.table || []).map((p) => ({ tab: g.key, label: g.label, icon: s.icon, title: s.title, sec: i + 1, n: '', penalty: p, say: `${p.name}: ${p.rule}` })))));

export function searchRules(book, query) {
  const all = flat(book), typed = clean(query).split(' ').filter(Boolean), kept = typed.filter((w) => !FILLER.has(w)), vocab = new Set([...TOPICS.flatMap((x) => x.words), ...all.flatMap((r) => clean(r.say).split(' '))]);
  let fixed = '';
  const words = (kept.length ? kept : typed).map((w) => {
    if (w.length < 5 || vocab.has(w) || [...vocab].some((v) => v.startsWith(stem(w)))) return w; const guess = [...vocab].find((v) => v.length > 3 && near(w, v)); if (guess) fixed = guess; return guess || w;
  });
  const asks = words.map((w) => ({ w, re: w.length > 3 ? starts(w) : whole(w), full: whole(w), topics: TOPICS.filter((x) => x.words.some((v) => v === w || stem(v) === stem(w) || (w.length >= 4 && v.startsWith(w)))) }));
  const hits = all.map((r) => {
    const head = r.penalty ? r.penalty.name : /^([^:.]{3,42}): /.exec(r.text)?.[1] || ''; let score = 0, met = 0, said = 0;
    for (const a of asks) {
      let s = 0; const about = a.topics.find((x) => x.about.test(r.say)), home = a.topics.some((x) => x.sections.includes(r.title)), says = a.full.test(r.say);
      if (about) s += home ? 9 : 3; else if (home) s += 5; if (a.re.test(r.title)) s += 4; if (head && a.re.test(head)) s += 5; if (says) s += 2; else if (a.re.test(r.say)) s += 1;
      if (says || a.re.test(r.say)) said += 1; if (s) met += 1; score += s;
    }
    return { ...r, score: score * (met / asks.length) ** 2, met, said };
  }).filter((r) => r.score > 0);
  const best = Math.max(0, ...hits.map((r) => r.score)), bar = Math.max(asks.length > 1 ? 7 : 5, best * 0.5), order = (list) => list.sort((a, b) => b.score - a.score || 0);
  const about = order(hits.filter((r) => r.score >= bar)), in1 = new Set(about), also = order(hits.filter((r) => !in1.has(r) && r.said === asks.length));
  return { about, also, words: asks.map((a) => a.w), fixed };
}
// Splits a text so the searched words can be highlighted: [[text, is it a match]].
export function marks(text, words = []) {
  if (!words.length) return [[text, false]]; const re = new RegExp(`(?<![a-z0-9])(?:${words.map((w) => (w.length > 3 ? `${esc(stem(w))}[a-z]*` : `${esc(stem(w))}(?:e?s|d|ed)?(?![a-z0-9])`)).join('|')})`, 'gi'), out = []; let i = 0;
  for (const m of text.matchAll(re)) { if (m.index > i) out.push([text.slice(i, m.index), false]); out.push([m[0], true]); i = m.index + m[0].length; }
  out.push([text.slice(i), false]); return out;
}

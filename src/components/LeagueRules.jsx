// The Commissioner's Desk → Settings → League rules: change as many as he wants, then save them together after seeing every one before and after. How each rule works is in the Rulebook.
import React, { useState } from 'react';
import { OfficePanel } from './OfficeKit.jsx';
import RuleRow from './RuleRow.jsx';
import Ask from './Ask.jsx';
import { useLeagueNumbers, setLeagueRules } from '../data/schedule.js';
import { getTeams, currentSeason } from '../data/teams.js';
import { teamCapUsed } from '../data/players.js';
import { teamAssets } from '../data/trades.js';
import { RULE_GROUPS, RULES, RULE_KEYS, ruleError, ruleText } from '../lib/leagueRules.js';
import { nick } from '../lib/boothTips.js';
import { links } from '../lib/router.js';

// What he should know before saving: teams a lower cap or roster size would leave over the limit, and players who could slip right away.
function heads(to) {
  const out = [], over = (test) => getTeams().filter(test).map(nick), say = (l, what, fix) => l.length && out.push(`${l.length > 4 ? `${l.length} teams are` : `The ${l.join(', ')} are`} over ${what}. Nobody is cut, but they can't ${fix} until they're under it.`);
  if (to.cap_limit) say(over((t) => teamCapUsed(t.id) > to.cap_limit), 'that cap', 'add salary');
  if (to.max_roster) say(over((t) => teamAssets(t.id).players.length > to.max_roster), 'that roster size', 'add players');
  if (to.regression_from_season <= currentSeason()) out.push('Older players can start slipping at the very next birthday step.');
  return out;
}

export default function LeagueRules({ canControl }) {
  const [version, setVersion] = useState(0), [edits, setEdits] = useState({}), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), nums = useLeagueNumbers(RULE_KEYS, version);
  if (!nums) return <p className="ofc-none">Loading the rules...</p>;
  const was = (r) => nums[r.key] ?? r.normal, now = (r) => (r.key in edits ? edits[r.key] : was(r)), changed = RULES.filter((r) => now(r) !== was(r)), bad = changed.some((r) => ruleError(r, now(r))), to = Object.fromEntries(changed.map((r) => [r.key, now(r)]));
  const save = async () => { setBusy(true); setErr(''); try { await setLeagueRules(to); setAsk(false); setEdits({}); setVersion((v) => v + 1); } catch (e) { setErr(e.message); } setBusy(false); };
  return (
    <OfficePanel title="League rules" tools={<a className="dk-link" href={links.rulebook}>Open the Rulebook</a>}>
      {RULE_GROUPS.map((g) => (
        <section key={g.title} className="rr"><h3>{g.title}</h3>{g.note && <p className="rr-note">{g.note}</p>}
          <ul>{g.rules.map((r) => <RuleRow key={r.key} rule={r} value={now(r)} was={was(r)} disabled={!canControl || busy} onChange={(v) => setEdits((e) => ({ ...e, [r.key]: v }))} />)}</ul></section>
      ))}
      {changed.length > 0 && <div className="rr-save"><b>{changed.length === 1 ? '1 rule changed' : `${changed.length} rules changed`}</b><button type="button" className="ofc-btn" onClick={() => setEdits({})}>Undo</button><button type="button" className="ofc-main" disabled={!canControl || bad} onClick={() => { setErr(''); setAsk(true); }}>Save</button></div>}
      {ask && (
        <Ask title={changed.length === 1 ? 'Change this rule?' : `Change these ${changed.length} rules?`} yes="Save" busyText="Saving..." {...{ busy, err }} onYes={save} onClose={() => setAsk(false)}>
          <dl className="ask-rules">{changed.map((r) => <div key={r.key}><dt>{r.name}</dt><dd>{ruleText(r, was(r))}</dd><i aria-label="to">→</i><dd><b>{ruleText(r, now(r))}</b></dd></div>)}</dl>
          {heads(to).map((t) => <p key={t}><b>{t}</b></p>)}
          <p>It's the same for all 16 teams, and the Rulebook updates itself.</p>
        </Ask>
      )}
    </OfficePanel>
  );
}

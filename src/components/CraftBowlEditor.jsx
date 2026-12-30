import React, { useEffect, useState } from 'react';
import Menu from './Menu.jsx';
import { prepareLogo } from '../lib/logoCheck.js';
import { getTeams } from '../data/teams.js';
import { savePlan, uploadPlanLogo, openStadiums, roman, CB_NETWORKS, takenNetworks, setPlanNetwork } from '../data/craftBowlPlans.js';

// Edit one season's Craft Bowl: upload a logo, pick its two colors, pick the stadium (the ones that hosted within 3 seasons
// are greyed out) or roll the dice, and pick the network that airs it (saved right away; the network that has the season
// before or after is greyed out). onRoll(season) runs the dice animation on the tile and resolves to the stadium it lands on.
export default function CraftBowlEditor({ plan, plans, stadiums, canControl, onRoll, rolling }) {
  const [draft, setDraft] = useState(plan), [file, setFile] = useState(null), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { setDraft(plan); setFile(null); setMsg(''); }, [plan.season]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setDraft((d) => ({ ...d, stadium: plan.stadium })); }, [plan.stadium]);   // the dice saves the stadium right away
  const teams = getTeams(), open = new Set(openStadiums(plans, plan.season, teams.map((t) => t.id)));
  const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
  const pickFile = async (e) => { setMsg(''); try { const f = await prepareLogo(e.target.files?.[0], { solid: true }); setFile(f); set('logo', f.preview); } catch (err) { setMsg(`⚠️ ${err.message}`); } };
  const roll = async () => { setMsg(''); try { const id = await onRoll(plan.season); if (id) setMsg(`🎲 Landed on ${stadiums[id]?.name || id}. Saved.`); } catch (err) { setMsg(`⚠️ ${err.message}`); } };
  const save = async () => {
    setBusy(true); setMsg('');
    try { const logo = file ? await uploadPlanLogo(plan.season, file.blob) : draft.logo; await savePlan({ ...draft, logo }); setDraft((d) => ({ ...d, logo })); setFile(null); setMsg('✅ Saved'); }
    catch (err) { setMsg(`⚠️ ${err.message}`); }
    setBusy(false);
  };
  const pickNet = async (net) => { setMsg(''); try { await setPlanNetwork(plan.season, net); setMsg(`📺 ${net.toUpperCase()} has Craft Bowl ${roman(plan.season)}. Saved.`); } catch (err) { setMsg(`⚠️ ${err.message}`); } };
  const taken = takenNetworks(plans, plan.season);
  const changed = JSON.stringify({ ...draft, network: null }) !== JSON.stringify({ ...plan, network: null });
  return (
    <section className="card cb-edit" style={{ '--cb1': draft.primary, '--cb2': draft.secondary }}>
      <h3>Craft Bowl {roman(plan.season)} <small className="dim">Season {plan.season}</small></h3>
      <div className="cb-fields">
        <div className="cb-field"><span>🖼️ Logo</span>
          <label className={`btn small${canControl ? '' : ' disabled'}`}>Upload a picture<input hidden type="file" accept="image/*" disabled={!canControl} onChange={pickFile} /></label>
          {draft.logo && <button type="button" className="btn ghost small" disabled={!canControl} onClick={() => { setFile(null); set('logo', null); }}>Remove</button>}
        </div>
        <label className="cb-field"><span>🎨 Primary</span><input type="color" value={draft.primary} disabled={!canControl} onChange={(e) => set('primary', e.target.value)} /><code>{draft.primary}</code></label>
        <label className="cb-field"><span>🎨 Secondary</span><input type="color" value={draft.secondary} disabled={!canControl} onChange={(e) => set('secondary', e.target.value)} /><code>{draft.secondary}</code></label>
        <div className="cb-field cb-where-pick"><span>📍 Stadium</span>
          <Menu label="Stadium" value={draft.stadium || ''} disabled={!canControl || rolling} onPick={(v) => set('stadium', v || null)}
            options={[{ value: '', label: 'Pick a stadium' }, ...teams.map((t) => ({ value: t.id, label: stadiums[t.id]?.name || t.name, color: t.color, off: !open.has(t.id), note: open.has(t.id) ? t.code : 'Hosted lately' }))]} />
          <button type="button" className={`btn cb-dice${rolling ? ' spin' : ''}`} disabled={!canControl || rolling} onClick={roll} title="Pick a random stadium (follows the 3-season rule)">Randomize</button>
        </div>
        <div className="cb-field"><span>📺 Network</span>
          <Menu label="Network" value={plan.network || ''} disabled={!canControl} onPick={(v) => v && pickNet(v)}
            options={[...(plan.network ? [] : [{ value: '', label: 'Pick a network' }]), ...CB_NETWORKS.map(([k, name]) => ({ value: k, label: name, off: taken.includes(k) && k !== plan.network, note: taken.includes(k) ? 'Season before or after' : undefined }))]} />
        </div>
      </div>
      <div className="cb-save">
        <button className="btn" disabled={!canControl || busy || rolling || !changed} onClick={save}>{busy ? 'Saving…' : 'Save'}</button>
        {changed && <button className="btn ghost" onClick={() => { setDraft(plan); setFile(null); }}>Undo</button>}
        {msg && <span className={msg.startsWith('⚠️') ? 'warn' : 'good'}>{msg}</span>}
      </div>
    </section>
  );
}

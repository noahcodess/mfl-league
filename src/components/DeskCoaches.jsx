// The Commissioner's Desk → Coaches: every team's coach with who's online right now, adding a new one, and (tap a line) his look, ratings, password, team and account, or hiring and firing a bot team's coach.
import React, { useState } from 'react';
import { OfficePanel } from './OfficeKit.jsx';
import AddCoach from './AddCoach.jsx';
import CoachMarket from './CoachMarket.jsx';
import Modal from './Modal.jsx';
import CoachRow from './CoachRow.jsx';
import CoachEditor from './CoachEditor.jsx';
import TempPasswordModal from './TempPasswordModal.jsx';
import { byNick } from './TeamPicker.jsx';
import { useAccounts } from '../data/deskData.js';
import { useCoaches } from '../data/coaches.js';

export default function DeskCoaches({ canControl, readOnly, desk }) {
  const { accounts, invites, error, reload } = useAccounts(), [version, setVersion] = useState(0), coaches = useCoaches(version) || {}, [edit, setEdit] = useState(null), [hire, setHire] = useState(null), [secret, setSecret] = useState(null), [pick, setPick] = useState('');
  const humans = (accounts || []).filter((a) => a.role === 'coach'), of = (id) => humans.find((a) => a.team_id === id), inv = (id) => invites.find((i) => i.team_id === id), taken = new Set([...humans.map((a) => a.team_id), ...invites.map((i) => i.team_id)].filter(Boolean));
  const teams = byNick(), real = teams.filter((t) => of(t.id) || inv(t.id)), open = teams.filter((t) => !real.includes(t)), loose = humans.filter((a) => !a.team_id), on = real.filter((t) => desk.presence[t.id]?.online).length;
  const inviteTo = (id) => { setPick(id); const el = document.getElementById('dk-new-name'); el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); el?.focus({ preventScroll: true }); };
  const row = (t) => <CoachRow key={t.id} team={t} coach={coaches[t.id]} account={of(t.id)} invite={inv(t.id)} presence={desk.presence[t.id]} {...{ taken, readOnly, canControl, reload }} onEdit={() => setEdit(t)} onInvite={() => inviteTo(t.id)} onHire={() => setHire(t)} onSecret={setSecret} />;
  return (
    <div className="dk-two">
      <div className="dk-stack">
        {error && <p className="ofc-err">{error}</p>}
        <OfficePanel title="Coaches" note={`${real.length} of 16 teams, ${on} online`}>
          {!accounts ? <p className="ofc-none">Loading the coaches...</p> : real.length + loose.length ? <ul className="dk-coaches">{real.map(row)}{loose.map((a) => <CoachRow key={a.user_id} account={a} {...{ taken, readOnly, canControl, reload }} onSecret={setSecret} />)}</ul> : <p className="ofc-none">No coaches yet. Add the first one.</p>}
        </OfficePanel>
        {accounts && open.length > 0 && <OfficePanel title="Teams run by bots" note={`${open.length}`}><ul className="dk-coaches">{open.map(row)}</ul></OfficePanel>}
      </div>
      {!readOnly && <div className="dk-side"><AddCoach taken={taken} team={pick} setTeam={setPick} onAdded={reload} /></div>}
      {edit && <CoachEditor coach={coaches[edit.id]} team={edit} onClose={() => setEdit(null)} onSaved={() => setVersion((v) => v + 1)} />}
      {hire && <Modal className="cmk-modal" onClose={() => setHire(null)}><button className="modal-x" onClick={() => setHire(null)} aria-label="Close">×</button><h2>A new coach for the {hire.nickname || hire.name}</h2><CoachMarket pickFor={hire} onPicked={() => setHire(null)} /></Modal>}
      <TempPasswordModal result={secret} onClose={() => setSecret(null)} />
    </div>
  );
}

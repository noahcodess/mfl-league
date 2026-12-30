import React, { useState } from 'react';
import { OfficePanel } from './OfficeKit.jsx';
import TeamBadge from './TeamBadge.jsx';
import TeamEditor from './TeamEditor.jsx';
import RivalryList from './RivalryList.jsx';
import { byNick } from './TeamPicker.jsx';
import { getConferences } from '../data/teams.js';

// Commissioner's Desk → Teams: every team by conference (tap one to change its name, abbreviation, colors, logo, stadium and jerseys), and the rivalries.
export default function TeamEditList({ canControl, reload }) {
  const [open, setOpen] = useState(null);
  return (
    <div className="dk-two even">
      {getConferences().map((c) => (
        <OfficePanel key={c} title={c} note="Tap a team to change it">
          <ul className="dk-teams">{byNick().filter((t) => t.conference === c).map((t) => (
            <li key={t.id}><button type="button" style={{ '--c': t.color }} onClick={() => setOpen(t)}><TeamBadge team={t} size="sm" /><span><b>{t.name}</b><small>{t.code}</small></span><i style={{ background: t.color }} /><i style={{ background: t.accent }} /></button></li>
          ))}</ul>
        </OfficePanel>
      ))}
      <RivalryList canControl={canControl} />
      {open && <TeamEditor team={open} canControl={canControl} onClose={() => setOpen(null)} onSaved={reload} />}
    </div>
  );
}

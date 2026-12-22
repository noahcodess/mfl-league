import React, { useState } from 'react';

// Simple tabs: pass [{ key, label, render, title?, count? }] (title = hover tip, count = a number that needs attention); only the open tab is
// drawn, so busy screens stay short. look="line": plain words with an underline (My Team, the signing screens).
export default function Tabs({ tabs, initial, look }) {
  const [open, setOpen] = useState(initial || tabs[0]?.key);
  const current = tabs.find((t) => t.key === open) || tabs[0];
  return (
    <div className={`tabs${look ? ` ${look}` : ''}`}>
      <div className="tab-bar" role="tablist">
        {tabs.map((t) => (
          <button key={t.key} role="tab" title={t.title} aria-selected={t.key === current.key} className={t.key === current.key ? 'on' : ''} onClick={(e) => { setOpen(t.key); if (look) e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' }); }}>
            {t.label}{t.count > 0 && <em>{t.count}</em>}
          </button>
        ))}
      </div>
      <div className="tab-body" key={current.key}>{current.render()}</div>
    </div>
  );
}

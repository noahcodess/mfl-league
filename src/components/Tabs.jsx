import React, { useEffect, useRef, useState } from 'react';

// Simple tabs: pass [{ key, label, render, title?, count? }] (title = hover tip, count = a number that needs attention); only the open tab is
// drawn, so busy screens stay short. look="line": one joined bar, the open one filled in the team's color (My Team, the signing screens).
export default function Tabs({ tabs, initial, look }) {
  const [open, setOpen] = useState(initial || tabs[0]?.key), bar = useRef(null);
  useEffect(() => { if (look && bar.current) { const on = bar.current.querySelector('.on'); if (on) bar.current.scrollLeft = on.offsetLeft - (bar.current.clientWidth - on.offsetWidth) / 2; } }, [open, tabs.reduce((n, t) => n + (t.count || 0), 0)]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = tabs.find((t) => t.key === open) || tabs[0];
  return (
    <div className={`tabs${look ? ` ${look}` : ''}`}>
      <div className="tab-bar" ref={bar} role="tablist">
        {tabs.map((t) => (
          <button key={t.key} role="tab" title={t.title} aria-selected={t.key === current.key} className={t.key === current.key ? 'on' : ''} onClick={() => setOpen(t.key)}>
            {t.label}{t.count > 0 && <em>{t.count}</em>}
          </button>
        ))}
      </div>
      <div className="tab-body" key={current.key}>{current.render()}</div>
    </div>
  );
}

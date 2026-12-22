import React from 'react';

// The signing screens' big 8-bit bar: 20 chunky blocks that light up, with a word on the right. value: 0-100. tone: hot | warm | cold. mark: { at, label } puts a
// notch on it (where he signs). note: one small line under it.
export default function PixelBar({ label, value, word, tone, mark, note }) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div className={`pxb ${tone}${mark && v >= mark.at ? ' over' : ''}`}>
      <div className="pxb-top"><span>{label}</span><b key={word}>{word}</b></div>
      <div className="pxb-bar" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} aria-valuetext={word}>
        <span className="pxb-fill" style={{ width: `${v}%` }}><i /></span>
        <span className="pxb-grid" />
        {mark && <span className="pxb-mark" style={{ left: `${mark.at}%` }} />}
      </div>
      {(note || mark) && <div className="pxb-foot">{note && <small>{note}</small>}{mark && <small className="pxb-at" style={{ left: `${mark.at}%` }}>{mark.label}</small>}</div>}
    </div>
  );
}

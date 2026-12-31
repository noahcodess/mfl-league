// A replay of an earlier play inside a break: its own little field, the play acted out by its replay plan (quick, then slow
// when something happens), then it holds a beat and runs again. clip: from clipFor. team: the home team (whose field it is). looks: the sprites.
import React, { useMemo, useRef } from 'react';
import GameField from './GameField.jsx';
import { useStadiums } from '../data/stadiums.js';
import { seek } from '../lib/sceneBuild.js';
import { drawSmooth } from '../lib/sceneSmooth.js';
import { rateAt } from '../lib/replayPlan.js';
import { camTarget } from '../lib/broadcastCam.js';

export default function ReplayClip({ clip, team, looks }) {
  const look = useStadiums()[team.id], st = useRef(null); st.current ||= { rt: clip.rp.from, last: 0, cur: seek(clip.S, clip.rp.from), hold: 0, cut: true };
  const live = useMemo(() => ({
    target() { const c = st.current, cut = c.cut; c.cut = false; return { ...camTarget(clip.S, c.cur, { phase: 'replay', t: c.rt, replay: clip.rp }), cut }; },
    draw(ctx, cam) {
      const c = st.current, now = performance.now(), dt = c.last ? Math.min(0.1, (now - c.last) / 1000) : 0; c.last = now;
      if (c.rt < clip.rp.to) c.rt = Math.min(clip.rp.to, c.rt + dt * rateAt(clip.rp, c.rt));
      else if ((c.hold += dt) > 1.1) { c.rt = clip.rp.from; c.hold = 0; c.cur = seek(clip.S, clip.rp.from); c.cut = true; }   // hold on the finish, then run it back
      c.cur = seek(c.cur, c.rt);
      drawSmooth(ctx, c.cur, cam, looks, c.rt, clip.rp.who);
    },
  }), [clip, looks]);
  return <div className="rclip"><GameField team={team} look={look} live={live} /><b className="rclip-tag">REPLAY</b></div>;
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { WORLD_W, WORLD_H, VIEW_W, VIEW_H } from '../lib/fieldLayout.js';
import { drawField } from '../lib/fieldDraw.js';
import { drawSurroundings, makeFans, drawFans } from '../lib/standsDraw.js';
import { SPOTS, clampCam, glide, blit } from '../lib/gameCamera.js';
import { leagueLogo } from '../data/logos.js';
import { useImage } from '../lib/useImage.js';
import { shotPixels } from '../lib/screenPixels.js';
import { steady } from '../lib/steadyTimer.js';

const TOUR = ['wide', 'midfield', 'left', 'stands', 'right'];
// The game screen: a team's stadium through the one game camera. Buttons jump to a spot, +/- and the mouse wheel zoom,
// dragging pans, and "Camera demo" glides around on its own. Fans in the front rows move. The game's players will be drawn here.
// shot: { from, to, k } runs a hands-off camera move instead (broadcast intros): no buttons, no dragging, and a screen 3x
// (or 6x) the usual size so at the widest zoom every field pixel is exactly 2x2 (or 4x4) screen pixels and nothing shimmers.
// crowd: 'normal', 'bloodbath', or a color every fan wears.
// live: { target() -> camera spot (plus k: how quickly it gets there, cut: jump there, free: it may look past the edge), draw(ctx, cam), shake() -> { dx, dy } or null } lets a broadcast steer the camera and paint players over the field every frame.
export default function GameField({ team, look = {}, crowd = 'normal', shot = null, live = null }) {
  const liveRef = useRef(live); liveRef.current = live;
  const view = useRef(null);
  const world = useRef(null), base = useRef(null);
  const cam = useRef(shot?.from || SPOTS.wide.cam), target = useRef(shot?.to || SPOTS.wide.cam);
  const drawn = useRef(0), [spot, setSpot] = useState('wide');
  const [demo, setDemo] = useState(false);
  const big = useMemo(() => (shotPixels() > 2880 ? 6 : live && shotPixels() <= VIEW_W * 2 ? 2 : 3), []); // eslint-disable-line react-hooks/exhaustive-deps -- a phone's live game doesn't draw pixels it can't show
  const teamLogo = useImage(team.logo), mfl = useImage(leagueLogo.light);

  useEffect(() => { // paint the stadium once, then keep the fans moving
    const mk = () => { const c = document.createElement('canvas'); c.width = WORLD_W; c.height = WORLD_H; return c; };
    base.current = mk(); world.current = mk();
    const bctx = base.current.getContext('2d');
    drawSurroundings(bctx, team, look.style); drawField(bctx, team, { teamLogo, leagueLogo: mfl }, look);
    const fans = makeFans(team, crowd), wctx = world.current.getContext('2d');
    let tick = 0;
    const beat = () => { wctx.drawImage(base.current, 0, 0); drawFans(wctx, fans, tick); tick += 1; };
    beat();
    const id = setInterval(beat, 200);
    return () => clearInterval(id);
  }, [team.id, team.color, team.accent, teamLogo, mfl, crowd, look.font, look.design, look.style, look.shadow, look.shadowColor]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // camera
    let raf, seen = performance.now();
    const paint = () => {
      const now = performance.now(), n = Math.min(4, (now - (drawn.current || now - 16.7)) / 16.7), want = liveRef.current?.target(); drawn.current = now;   // n: how many 1/60ths since the last picture, so the camera is as quick on every screen
      if (want) target.current = want.free ? want : clampCam(want);
      cam.current = want?.cut ? target.current : glide(cam.current, target.current, want ? 1 - (1 - (want.k || 0.07)) ** n : shot?.k);   // cut: straight there
      if (view.current && world.current) {
        const ctx = view.current.getContext('2d'), sh = liveRef.current?.shake?.(), c = sh ? { ...cam.current, x: cam.current.x + sh.dx, y: cam.current.y + sh.dy } : cam.current;   // a loud crowd can shake the shot
        blit(ctx, world.current, c);
        liveRef.current?.draw(ctx, c);
      }
    };
    const frame = () => { seen = performance.now(); paint(); raf = requestAnimationFrame(frame); }; raf = requestAnimationFrame(frame);
    const stop = liveRef.current ? steady(() => { if (performance.now() - seen > 400) paint(); }, 50) : null;   // a browser stops drawing a window that's covered up. The game goes on anyway
    return () => { cancelAnimationFrame(raf); stop?.(); };
  }, []);
  useEffect(() => {
    if (!demo) return undefined;
    let i = 0;
    const id = setInterval(() => { i = (i + 1) % TOUR.length; target.current = SPOTS[TOUR[i]].cam; setSpot(TOUR[i]); }, 2600);
    return () => clearInterval(id);
  }, [demo]);

  const go = (key) => { setDemo(false); setSpot(key); target.current = SPOTS[key].cam; };
  const zoom = (f) => { setDemo(false); setSpot(''); target.current = clampCam({ ...target.current, zoom: target.current.zoom * f }); };
  const drag = useRef(null);
  const move = (e) => {
    if (!drag.current) return;
    const k = VIEW_W / e.currentTarget.getBoundingClientRect().width / cam.current.zoom;
    target.current = clampCam({ ...target.current, x: target.current.x - (e.clientX - drag.current.x) * k, y: target.current.y - (e.clientY - drag.current.y) * k });
    drag.current = { x: e.clientX, y: e.clientY };
  };
  return (
    <div className={`game-field${shot || live ? ' gf-shot' : ''}`}>
      {shot || live ? <canvas ref={view} width={VIEW_W * big} height={VIEW_H * big} className="gf-screen" style={shotPixels() <= VIEW_W * big ? { imageRendering: 'auto' } : undefined} /> : <canvas ref={view} width={VIEW_W} height={VIEW_H} className="gf-screen"
        onPointerDown={(e) => { setDemo(false); setSpot(''); drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={move} onPointerUp={() => { drag.current = null; }}
        onWheel={(e) => zoom(e.deltaY < 0 ? 1.15 : 0.87)} />}
      {!shot && !live && <div className="gf-controls">
        {Object.entries(SPOTS).map(([k, s]) => <button key={k} className={spot === k ? 'on' : ''} onClick={() => go(k)}>{s.label}</button>)}
        <span className="gf-zoom"><button onClick={() => zoom(0.75)}>−</button><button onClick={() => zoom(1.33)}>+</button></span>
        <button className={demo ? 'on' : ''} onClick={() => setDemo(!demo)}>🎥 Camera demo</button>
      </div>}
    </div>
  );
}

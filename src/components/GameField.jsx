import React, { useEffect, useMemo, useRef, useState } from 'react';
import { WORLD_W, VIEW_W, VIEW_H, FIELD, WIDE } from '../lib/fieldLayout.js';
import { drawField } from '../lib/fieldDraw.js';
import { paintGround, paintStadium } from '../lib/stadiumFloor.js';
import { fillSeats } from '../lib/crowdSeats.js';
import { fanSheets, PEOPLE } from '../lib/fanArt.js';
import { drawFans, WATCHING } from '../lib/fanLife.js';
import { SPOTS, clampCam, glide } from '../lib/gameCamera.js';
import { blit } from '../lib/gameView.js';
import { leagueLogo } from '../data/logos.js';
import { useImage } from '../lib/useImage.js';
import { shotPixels } from '../lib/screenPixels.js';
import { steady } from '../lib/steadyTimer.js';

const TOUR = ['wide', 'midfield', 'left', 'stands', 'right'], FULL = { fill: 0.9, visitors: 0.06, seed: 3 };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// One picture of the stadium (L: straight down or the broadcast angle): everything that never moves, and who's in which seat.
function picture(L, ground, team, style, house, empty) {
  const base = canvas(WORLD_W, L.H), b = base.getContext('2d'), h0 = FIELD.floorBottom - FIELD.floorTop; b.imageSmoothingEnabled = L.q !== 1; b.imageSmoothingQuality = 'high';
  b.drawImage(ground, 0, FIELD.floorTop, WORLD_W, h0, 0, L.floorTop, WORLD_W, L.floorBottom - L.floorTop); b.imageSmoothingEnabled = false; paintStadium(b, team, style, L, empty);
  return { L, base, world: canvas(WORLD_W, L.H), fans: fillSeats(L, house, PEOPLE), fresh: true };
}

// The game screen: a team's stadium through the one game camera. Buttons jump to a spot, +/- and the mouse wheel zoom,
// dragging pans, and "Camera demo" glides around on its own. The crowd in the stands moves, and the game's players are drawn here.
// shot: { from, to, k } runs a hands-off camera move instead (broadcast intros): no buttons, no dragging, and a screen 3x
// (or 6x) the usual size so at the widest zoom every field pixel is exactly 2x2 (or 4x4) screen pixels and nothing shimmers.
// crowd: 'normal', 'bloodbath', or a color every home fan wears. away: the visitors (their fans' colors). house: { fill, visitors, seed } from the game's attendance.
// live: { target() -> camera spot (plus k: how quickly it gets there, cut: jump there, free: it may look past the edge, wide: the broadcast angle), draw(ctx, cam), shake() -> { dx, dy } or null, moods() -> what the
// fans are doing (crowdTake) } lets a broadcast steer the camera and paint players over the field every frame.
export default function GameField({ team, away = null, look = {}, crowd = 'normal', house = null, shot = null, live = null }) {
  const liveRef = useRef(live); liveRef.current = live;
  const view = useRef(null), pics = useRef(null);
  const cam = useRef(shot?.from || SPOTS.wide.cam), target = useRef(shot?.to || SPOTS.wide.cam);
  const drawn = useRef(0), [spot, setSpot] = useState('wide');
  const [demo, setDemo] = useState(false);
  const big = useMemo(() => (shotPixels() > 2880 ? 6 : live && shotPixels() <= VIEW_W * 2 ? 2 : 3), []); // eslint-disable-line react-hooks/exhaustive-deps -- a phone's live game doesn't draw pixels it can't show
  const teamLogo = useImage(team.logo), mfl = useImage(leagueLogo.light), seats = house || FULL;

  useEffect(() => { // paint the stadium once (each angle the first time it's needed), then keep the fans moving
    const ground = canvas(WORLD_W, FIELD.H), g = ground.getContext('2d'); paintGround(g, team); drawField(g, team, { teamLogo, leagueLogo: mfl }, look);
    const sheets = fanSheets(team, away, crowd), made = {}, of = (wide) => (made[wide ? 1 : 0] ||= picture(wide ? WIDE : FIELD, ground, team, look.style, seats, !live));
    pics.current = of; let last = 0;
    const beat = () => {   // only the part he can see. A crowd that's jumping around moves twice as fast as one that's just sitting there
      const now = performance.now(), moods = liveRef.current?.moods?.() || WATCHING, calm = [moods.home, moods.away].every((m) => m.act === 'watch'); if (now - last < (calm ? 190 : 85) && last) return; last = now;
      const c = cam.current, p = of(c.wide), w = VIEW_W / c.zoom, h = VIEW_H / c.zoom, pad = 90, x0 = p.fresh ? 0 : Math.max(0, Math.floor(c.x - w * 0.55 - pad)), y0 = p.fresh ? 0 : Math.max(0, Math.floor(c.y - h / 2 - pad)), x1 = p.fresh ? WORLD_W : Math.min(WORLD_W, Math.ceil(c.x + w * 0.55 + pad)), y1 = p.fresh ? p.L.H : Math.min(p.L.H, Math.ceil(c.y + h / 2 + pad)), ctx = p.world.getContext('2d');
      p.fresh = false; if (x1 <= x0 || y1 <= y0) return; ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip(); ctx.drawImage(p.base, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0); drawFans(ctx, p.fans, sheets, moods, now, { L: p.L, x0: x0 - 14, x1: x1 + 14, y0: y0 - 26, y1: y1 + 26 }); ctx.restore();
    };
    beat();
    const id = setInterval(beat, 45);
    return () => { clearInterval(id); pics.current = null; };
  }, [team.id, team.color, team.accent, away?.id, teamLogo, mfl, crowd, seats.fill, seats.visitors, seats.seed, look.font, look.design, look.style, look.shadow, look.shadowColor]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // camera
    let raf, seen = performance.now();
    const paint = () => {
      const now = performance.now(), n = Math.min(4, (now - (drawn.current || now - 16.7)) / 16.7), want = liveRef.current?.target(); drawn.current = now;   // n: how many 1/60ths since the last picture, so the camera is as quick on every screen
      if (want) target.current = want.free ? want : clampCam(want);
      cam.current = want?.cut || !!target.current.wide !== !!cam.current.wide ? target.current : glide(cam.current, target.current, want ? 1 - (1 - (want.k || 0.07)) ** n : shot?.k);   // cut (or the other angle): straight there
      if (view.current && pics.current) {
        const ctx = view.current.getContext('2d'), sh = liveRef.current?.shake?.(), c = sh ? { ...cam.current, x: cam.current.x + sh.dx, y: cam.current.y + sh.dy } : cam.current;   // a loud crowd can shake the shot
        blit(ctx, pics.current(c.wide).world, c);
        liveRef.current?.draw(ctx, c);
      }
    };
    const frame = () => { seen = performance.now(); paint(); raf = requestAnimationFrame(frame); }; raf = requestAnimationFrame(frame);
    const stop = liveRef.current ? steady(() => { if (performance.now() - seen > 400) paint(); }, 50) : null;   // a browser stops drawing a window that's covered up. The game goes on anyway
    return () => { cancelAnimationFrame(raf); stop?.(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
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

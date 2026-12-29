// While a game is on: keeps the screen from going to sleep, and tells the browser this window is busy so it doesn't freeze it when it's covered up. Returns a
// stop function. Browsers without either just carry on as usual.
export function keepAwake() {
  let lock = null, off = false, free = () => {};
  const ask = async () => { if (off || document.visibilityState !== 'visible') return; try { lock = await navigator.wakeLock?.request('screen'); if (off) lock?.release(); } catch { /* the browser said no */ } };
  ask(); document.addEventListener('visibilitychange', ask);
  try { navigator.locks?.request(`mfl-on-air-${Math.random()}`, () => new Promise((done) => { free = done; if (off) done(); })).catch(() => null); } catch { /* not here */ }
  return () => { off = true; document.removeEventListener('visibilitychange', ask); lock?.release?.().catch?.(() => null); free(); };
}

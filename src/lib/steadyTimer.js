// A timer that keeps its pace in a tab nobody's looking at. Browsers slow a hidden tab's own timers to once a minute, and a coach
// watching on Discord would miss his whole key play. A tiny worker isn't slowed, so it does the counting. Returns a stop function.
export function steady(fn, ms) {
  let w = null, t = null;
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${Number(ms)})`], { type: 'text/javascript' }));
    w = new Worker(url); URL.revokeObjectURL(url); w.onmessage = fn; w.onerror = () => { w?.terminate(); w = null; t ??= setInterval(fn, ms); };
  } catch { t = setInterval(fn, ms); }   // no workers here: the ordinary one will do
  return () => { w?.terminate(); w = null; clearInterval(t); };
}

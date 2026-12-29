// The named commissioner windows. "Desk" = his second monitor (private info + controls); "Stage" = what he screen shares.
// Draft ones exist now; the Game ones come with the games.
export const WINDOWS = {
  draftDesk: { hash: '#draft-desk', name: 'mfl-draft-desk', title: 'Commissioner Window: Draft Desk' },
  draftStage: { hash: '#draft-stage', name: 'mfl-draft-stage', title: 'Commissioner Window: Draft Stage' },
  gameDesk: { hash: '#game-desk', name: 'mfl-game-desk', title: 'Commissioner Window: Game Desk' },
  gameStage: { hash: '#game-stage', name: 'mfl-game-stage', title: 'Commissioner Window: Game Stage' },
};

// The Broadcast Booth for one game (its controls drive the broadcast in the main window). It's made for the bottom third of a monitor turned on its side, and it
// opens where he left it last time, at the size he left it.
const SPOT = 'mfl-booth-spot';
export const openGameBooth = (gameId) => { let at = {}; try { at = JSON.parse(localStorage.getItem(SPOT)) || {}; } catch { /* nothing saved */ } return openWindow({ hash: `#game-booth-${gameId}`, name: `mfl-booth-${gameId}`, w: at.w || 1080, h: at.h || 680, x: at.x, y: at.y }); };
export const keepBoothSpot = () => { try { if (window.outerWidth > 300) localStorage.setItem(SPOT, JSON.stringify({ w: window.outerWidth, h: window.outerHeight, x: window.screenX, y: window.screenY })); } catch { /* private mode */ } };

// Opens one (or brings it to the front) in its own small browser window (about half the screen, not a tab, not full screen) to drag onto another monitor.
export function openWindow(key) {
  const win = typeof key === 'string' ? WINDOWS[key] : key;
  const w = win.w || Math.round((window.screen.availWidth || 1440) / 2);
  const h = win.h || Math.round((window.screen.availHeight || 900) * 0.8);
  const opened = window.open(`${window.location.href.split('#')[0]}${win.hash}`, win.name, `width=${w},height=${h},left=${win.x ?? 40},top=${win.y ?? 40},resizable=yes,scrollbars=yes`);
  try { opened?.resizeTo(w, h); opened?.focus(); } catch { /* the browser decides */ }
  return opened;   // null: the browser blocked it
}

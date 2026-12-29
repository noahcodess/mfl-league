// When this play's graphic is up, in seconds of the play's own clock: [from, to]. The field goal bar stays until the kick.
export function slotWindow(pre, pace) {
  if (!pre || !pace) return null;
  if (pre.type === 'fg') return [0.5, pace.T0 + 0.6];
  if (pre.type === 'ballOn') return [0.6, Math.min(4, pace.T0 - 0.2)];
  return [0.4, pace.T0 - 0.25];
}

// Display helpers shared by every screen.
export function money(n) {
  if (n == null) return '-';
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  const k = Math.round(n / 10) / 100;
  return `$${Number.isInteger(k) ? k : k.toFixed(2)}K`;
}

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function plural(n, word) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export function shortDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// Just the day, on league time (Eastern): "Wednesday, January 6".
export const dayText = (iso) => new Date(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'America/New_York' });

// Attribute ratings are stored 1-99 for precision and shown out of 10. A 10 is rare (98+); 9 = really good.
export const outOf10 = (v) => (v >= 98 ? 10 : Math.max(1, Math.min(9, Math.round(v / 10))));

// Height in inches to feet and inches, like 6'2".
export const heightLabel = (inches) => (inches ? `${Math.floor(inches / 12)}'${inches % 12}"` : '-');

// The jukes, picture by picture: a jab step, a dart (plant and pop off it), a joystick (one way, the other way, gone) and a hop. Each has a version for cutting toward the camera (F: he
// plants the far foot) and away from it (N: the near foot). They're over in about a quarter of a second, and jukeSway moves his body with his feet so he never slides.
// [tilt, near upper arm, near forearm, far upper arm, far forearm, near thigh, near shin, far thigh, far shin, lift]
const arms = [22, 122], p = (tilt, nu, nf, nt, ns, ft, fs, lift = 0) => [tilt, nu, nf, ...arms, nt, ns, ft, fs, lift];
const other = (f) => [...f.slice(0, 5), f[7], f[8], f[5], f[6], ...f.slice(9)], both = (name, list) => ({ [`${name}N`]: list, [`${name}F`]: list.map(other) });
export const JUKES = {
  ...both('jab', [p(-4, -56, -20, 56, 30, -30, -62), p(18, -30, 22, -18, -62, 54, 2), p(20, -46, 4, 50, 6, -30, -70)]),
  ...both('dart', [p(-12, -66, -34, 66, 42, -38, -74), p(-2, -20, 34, 24, -58, 40, -44, 2), p(26, -34, 16, -34, -58, 66, -8, 1), p(20, -46, 2, 52, 4, -34, -78)]),
  ...both('joystick', [p(-8, -60, -26, 62, 40, -26, -58), p(6, -20, 30, 30, -56, 44, -50, 2), p(-14, -70, -40, -34, -70, 68, 44), p(4, -10, 40, 48, -46, 28, -62, 3), p(28, -36, 14, 68, -8, -36, -60, 1), p(20, -46, 0, -34, -80, 54, 4)]),
  ...both('hopcut', [p(32, -40, 10, 66, -56, 48, -62), p(-6, -64, -26, 44, -30, 30, -36, 4), p(22, -28, 26, 62, 6, -42, -78, 1)]),
};
export const JUKE_TIMES = { jab: [0.04, 0.1, 0.17], dart: [0.05, 0.1, 0.16, 0.24], joystick: [0.04, 0.085, 0.13, 0.175, 0.22, 0.29], hopcut: [0.05, 0.12, 0.2] };
export const JUKE_LONG = { jab: 0.18, dart: 0.25, joystick: 0.3, hopcut: 0.21 };
const LEAN = { jab: 0.16, dart: 0.3, joystick: 0.36, hopcut: 0.2 };

// He makes a move. go: 1 toward the camera, -1 away from it.
export const startJuke = (a, how, go, t) => { a.juke = { how, go, t0: t }; return `${how}${go > 0 ? 'F' : 'N'}`; };
// Yards his body is off his path right now: a shoulder one way, then across it the other way (a joystick goes there and back twice), and home.
export function jukeSway(a, t) {
  const j = a.juke; if (!j) return 0; const u = (t - j.t0) / JUKE_LONG[j.how]; if (u < 0 || u >= 1) return 0;
  return -j.go * LEAN[j.how] * Math.sin(u * Math.PI * (j.how === 'joystick' ? 3 : 2)) * (1 - u * u);
}

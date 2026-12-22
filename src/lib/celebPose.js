// Shorthand for writing celebration poses (celebMoves, celebQuick): facing us (F), side on (S), his back (BK), and the ones used over
// and over: hands up, the flex, and hands up while bouncing.
export const F = (p = {}) => ({ v: 'f', ...p }), S = (p = {}) => ({ v: 's', ...p }), BK = (p = {}) => ({ v: 'b', ...p });
export const both = (U, FA, more = {}) => F({ rU: U, rF: FA, lU: U, lF: FA, ...more });   // the same thing with both arms
export const UP = { rU: 160, rF: 174, lU: 160, lF: 174, long: 1.6 }, FLEX = { rU: 98, rF: 208, lU: 98, lF: 208 };
export const PUMP = [[0.2, F({ ...UP, lift: 6, rK: 3, lK: 3 })], [0.16, F({ ...UP, lean: 5 })], [0.2, F({ ...UP, lift: 6, rK: 3, lK: 3 })], [0.16, F({ ...UP, lean: -5 })]];   // hands up, bouncing

// Where a team's sideline is, in yards. Four benches each: the starting offense, the offense's backups, the defense's backups and the starting defense. The home team has the far side of
// the field and the visitors the near one. LAT: how far from the middle of the field (minus is the far side).
export const BENCHES = [{ key: 'off', at: 32.6 }, { key: 'off2', at: 44.2 }, { key: 'def2', at: 55.8 }, { key: 'def', at: 67.4 }];
export const BENCH_LONG = 10.6, SEATS = 12;      // yards, and how many fit on one
export const FAR_BENCH = -34.6, NEAR_BENCH = 33.4, EDGE = 28.9;   // EDGE: right behind the white border, where the coach walks
export const BOX = [25.5, 74.5];               // nobody on a sideline goes past these yard lines

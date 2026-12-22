// The team touchdown celebrations: who stands where and what everybody does. Each one: deep (how far into the end zone the
// scorer sets up), wide (how much room it takes behind him), min and max teammates, spots ([yards behind or past him, yards toward the
// camera] for each), len (seconds), and run(S, scorer, cast, { dir, act }), called once everyone is in place.

export const TEAM_ACTS = {
  chestBump: { label: 'Chest bump', deep: 6, wide: 2.6, min: 1, max: 1, len: 3.2, spots: [[-2.6, 0]],
    run(S, c, [m], { dir, act }) { S.ball.holder === c && S.loose(dir * 1.4, 1.6, 3); act(S, c, 'bump', -dir); act(S, m, 'bump', dir); S.when(S.t + 0.46, () => { S.hit = { t: S.t, amp: 3 }; }); } },

  bowling: { label: 'Bowling', deep: 7.9, wide: 5.6, min: 3, max: 5, len: 4.6, wait: 'pin', spots: [[-4.4, 0], [-5.3, -1], [-5.3, 1], [-6.2, 0.1], [-6.3, -1.9]],
    run(S, c, cast, { dir, act }) {
      act(S, c, 'bowl', -dir);
      S.when(S.t + 1.1, (s) => {   // he lets it go, end over end down the lane
        const first = cast[0]; s.throwBall(first.x + dir * 0.3, first.y, 0.14, 0.62, 0, (ss) => {
          ss.loose(-dir * 5, 1.6, 3.4); ss.hit = { t: ss.t, amp: 3 };
          cast.forEach((a, i) => ss.when(ss.t + i * 0.07, (s3) => { a.cel = null; s3.knock(a, 1.25, { back: i % 2 === 0, face: i % 2 ? -dir : dir }); s3.when(s3.t + 1.7, (s4) => act(s4, a, i % 2 ? 'hype' : 'fists')); }));   // strike
        }, { kick: true });
      });
    } },

  rowboat: { label: 'Row the boat', deep: 7.4, wide: 4.4, min: 2, max: 3, len: 4, spots: [[-1.5, 0], [-3, 0], [-4.5, 0]],
    run(S, c, cast, { dir, act }) { if (S.ball.holder === c) S.loose(dir * 1, 2, 3); [c, ...cast].forEach((a) => act(S, a, 'row', dir)); } },

  teamPhoto: { label: 'Team photo', deep: 5, wide: 0, min: 3, max: 5, len: 3.6, spots: [[-1.15, -0.85], [1.15, -0.85], [-2.4, -0.5], [2.4, -0.5], [0, -1.3]],
    run(S, c, cast, { act }) {
      act(S, c, 'photoStar'); cast.forEach((a, i) => act(S, a, i % 2 ? 'photoB' : 'photoA'));
      [0.72, 1.6, 2.44].forEach((t) => S.when(S.t + t, (s) => { s.flash = s.t; }));   // the camera flashes
    } },
};

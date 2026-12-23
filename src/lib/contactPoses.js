// The poses for two men who have their hands on each other: every way of tackling somebody and being tackled, running somebody over,
// tripping and catching yourself, and the hand fighting between a corner and a receiver at the line. Same numbers as fieldPoses:
// [tilt, near upper arm, near forearm, far upper arm, far forearm, near thigh, near shin, far thigh, far shin, lift]
const P = (...a) => a;
export const CONTACT = {
  // the tackler: arms around him from the front or the side, from behind (sitting back, dragging his weight), low around the legs, and holding on to a shoe
  hug: [P(20, 50, 82, 58, 96, 56, -10, -26, -62), P(25, 56, 88, 64, 102, 24, -40, 12, -34)],
  hugB: [P(4, 52, 84, 60, 92, 62, 30, 26, -20), P(-3, 48, 80, 56, 88, 50, 18, 36, -4)],
  hugLow: [P(66, 44, 78, 52, 92, 30, -48, -34, -58), P(70, 50, 84, 58, 98, 6, -62, -50, -40)],
  square: [P(34, 6, 84, 20, 92, 62, -22, -20, -64), P(38, 58, 80, 66, 88, 40, -30, -34, -70)],   // the last step before contact: he sinks and shoots his arms
  spear: [P(30, 86, 90, 80, 90, 10, -30, -30, -44)],                                                   // laid out at the legs (drawn tipped forward)
  // the runner: churning with somebody on his back, stood up and walked backward, tripped but catching himself, going through a man
  held: [P(26, -34, 20, 22, 122, 66, -6, -34, -78), P(30, -24, 32, 22, 122, 34, -40, -2, -40), P(26, -34, 20, 22, 122, -34, -78, 66, -6), P(30, -24, 32, 22, 122, -2, -40, 34, -40)],
  heldB: [P(-10, 40, 70, 22, 122, 38, 10, -14, -30), P(-15, 48, 82, 22, 122, 24, -10, 4, -20)],
  trip: [P(52, 66, 34, 22, 122, 20, -78, -52, -66), P(44, 44, 20, 22, 122, 78, -4, -44, -92), P(24, -10, 28, 22, 122, 50, 0, -36, -80)],
  truck: [P(34, -46, 8, 26, 124, 60, -28, -26, -70), P(52, -70, -36, 34, 118, 40, -34, -48, -72), P(24, -30, 24, 22, 122, 58, 2, -34, -82)],
  shed: [P(18, 96, 60, 22, 122, 58, 0, -34, -78), P(12, -60, -30, 22, 122, -30, -74, 54, 6)],                 // ripping the arm off him and going
  flat: [P(-14, 142, 168, 128, 152, 62, 40, 40, 6)],                                                   // run over: arms and feet up (drawn tipped back)
  // the line of scrimmage: both hands inside, a fistful of jersey, knocking the hands away, and getting an arm over the top
  jam: [P(24, 58, 96, 62, 98, 50, -24, -22, -52), P(30, 66, 88, 74, 92, 24, -40, 6, -46)],
  jersey: [P(14, 60, 88, 62, 96, 44, -6, -26, -60), P(18, 54, 94, 68, 88, -22, -58, 46, -4)],
  chop: [P(12, 60, 130, 40, 116, 46, -10, -24, -60), P(18, 78, 40, 66, 60, 20, -44, 10, -40), P(14, 30, 80, 92, 128, 48, -4, -30, -66)],
  armover: [P(16, 172, 150, 40, 90, 50, -4, -32, -70), P(24, 96, 48, -30, 6, -24, -70, 56, 4)],
};

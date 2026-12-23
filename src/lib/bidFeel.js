// How much a player likes a bid, 0 to 100, from the bid against his price. 80 is where he'd sign, and past that it climbs slower and slower,
// so two big bids never look tied. The server draws the same curve (bid_feel, migration 145).
export const SIGN_LINE = 80;
export const bidFeel = (score) => (score <= 1 ? Math.max(0, SIGN_LINE * score) : SIGN_LINE + (100 - SIGN_LINE) * (1 - Math.exp(-4 * (score - 1))));

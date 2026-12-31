// The Rulebook's coaching rules: how every coach decides, and what he does in the tricky spots at the end of a half or a game. From coachView, fourthDown, clockStop,
// simClock, simCalls and liveQb. Sections: { icon, title, rules: [text] }.
export const COACHING_RULES = [
  { icon: '🧠', title: 'Coaching Decisions', rules: [
    'Every coach thinks the same way on every snap: what are our chances to win if we do this, and if we do that? He looks at the score, the clock, the down, the spot, both teams\' timeouts, his own kicker, and who gets the ball after halftime.',
    'That decides 4th downs, two-point tries, tempo, timeouts, spikes, kneel-downs and onside kicks. A coach\'s personality and nerves only decide the close calls.',
    'Nobody goes for it on 4th and long unless it\'s about the last chance they\'ll get.',
    'Inside the other team\'s 40 a coach kicks it or goes for it, he almost never punts. The shakier his kicker is from that distance, the more he leans toward going for it.',
    'Coaches adjust to what\'s happening. If inside runs aren\'t working he leans away from them (he doesn\'t quit on them), if his quarterback keeps getting hit he calls quicker throws and screens, and he likes a receiver who has a good matchup. The defense adjusts too.',
    'The defense knows who the other team\'s most dangerous receiver is. The better he is than the man on him, and the more he\'s hurting them that day, the more a safety leans his way and the more room his corner gives him deep. That leaves less help on everybody else.',
    'A coach only knows what a real one would: the ratings and what has already happened. He never knows the coverage, who\'s having a good day, or how a play will turn out.',
    'Teams and players have good days and bad days. Both teams draw from the same small range before kickoff, whoever they are, and a wild day for a whole team is rare.',
    'On game day the best and the worst players are a touch closer than their stars say, the same for every team. The better team wins about 7 times out of 10. Nothing ever picks a winner.',
  ] },
  { icon: '♟️', title: 'Late-Game Decisions', rules: [
    'About to punt or kick on 4th down, tied or ahead late: he lets the clock run down first. The kicking unit only hurries on when his own team needs the time.',
    'A runner in the clear with a small lead goes down at the 1 instead of scoring, if a first down is enough to kneel out the clock.',
    'Down 9 to 11 in the last minute, he takes a makeable field goal on any down, because he needs two scores and there has to be time for the onside kick.',
    'When a field goal beats him and the offense is almost in range, the defense doesn\'t sit back in prevent.',
    'Killing the clock, a quarterback takes the sack instead of throwing it away (a throwaway stops the clock). With no timeouts and time running out, he does the opposite. On 4th down he never throws it away: somebody gets a chance at it, even covered, because an interception there costs the same as an incompletion. On 3rd down he almost never does either, unless a sack would cost him a field goal or a safety.',
    'Backed up inside his own 5, he calls more runs and quick throws, so nobody gets caught in the end zone.',
    'Going second in overtime after a stop, any score wins it, so he plays it safe and sets up the kick.',
    'About half of coaches spend a timeout to ice the kicker before a last-second kick that ties or wins the game. It doesn\'t change his odds.',
  ] },
];

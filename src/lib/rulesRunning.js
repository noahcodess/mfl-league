// The Rulebook's rules for the man with the ball: how he picks his way, his moves, the sideline (liveLane, liveJuke, edgeSense) and diving (liveDive). Same shape as the others: { icon, title, rules: [text] }.
export const RUNNING_RULES = [
  { icon: '👟', title: 'Running in the Open', rules: [
    'A runner works out where every defender can cut him off, and takes the way that gets him the farthest. With a safety coming across the field, he bends around him instead of running straight into him.',
    'He can also get a defender going one way, then cut back behind him. Better Vision sees more of these.',
    'It\'s harder to tackle a man from the side or from behind than square in the chest, so he picks angles that make it hard.',
    'When a tackler squares him up, he might make a move. Elusiveness and Agility decide how good it is, and the best ones cut twice before the tackler moves once. The tackler\'s Pursuit and Tackling decide if he falls for it. A move only buys a step: he still has to be tackled or missed.',
    'Near the sideline he can step out instead of taking the hit, and a tackler can shove him out.',
    'In the last 2 minutes of a half he knows what the clock is worth. If his team needs time, he gets all the yards he can and steps out at the last second. With no timeouts and almost no time left, he runs straight for the sideline. If his team is killing the clock, he stays in.',
    'On the last play of a half he never steps out. On 3rd and 4th down he won\'t step out short of the first down if he can help it.',
  ] },
  { icon: '🤸', title: 'Diving', rules: [
    'A runner about to get caught can dive for the first down, the goal line or the pylon. It happens about twice a game. If he can get there on his feet, he just runs.',
    'It\'s worth about a yard or two of ball stretched out in front of him, and the play is over where he lands. On 1st and 2nd down he usually keeps running instead. On 3rd and 4th down, and at the goal line, he goes for it.',
    'Better Vision knows how far he can really get. Others leave their feet too early and come up short.',
    'The defense stops a dive by tackling him before he takes off, meeting him in the air, or grabbing a leg. Tackling, strength and Hit Power against Break Tackle, strength and weight decide it. A ball stretched out like that is also easier to knock loose.',
    'A receiver who can\'t run under a pass can lay out for it. That can save a throw that\'s a little long, but only if it\'s low enough and within about a yard or two of him. Spectacular Catch and Catching decide if he hangs on, and he\'s down where he lands.',
    'A defender a step late can dive in and knock the ball away. Ball Skills decides how often.',
  ] },
];

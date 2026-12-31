// The Rulebook's rules about the people and the crowd: coaches and their ratings, schemes, bot coaches, fans, attendance, TV, coach accounts and what the commissioner can and can't do.
// From coaches.js, coachPlan, schemes, botBrain, bot_weekly, fanSupport, attendance, games (PRIME_PLAN), playerOfGame, invite_expires and leagueRules. S: leagueSetting(key, fallback).
import { COACH_RATINGS } from '../data/coaches.js';
import { OFFENSES, DEFENSES } from './schemes.js';

export const leagueRules = (S) => [
  { icon: '🧢', title: 'Coaches', rules: [
    'Every team has a head coach: a real person or a bot. A few seats are saved for coaches who are joining soon.',
    'A coach has 5 ratings from 1 to 99. Together they make his stars, on the same scale as the players\'.',
    ...COACH_RATINGS.map(([, name, what]) => `${name}: ${what}`),
    'Every one of them is a small edge. The roster decides games.',
    'When a real coach takes over a team, its bot coach steps aside. If he leaves, the same bot coach comes back.',
    'A coach can change his own outfit. His name, face and hair are up to the commissioner.',
  ] },
  { icon: '📐', title: 'Schemes', rules: [
    'A coach picks one scheme for his offense and one for his defense, or leaves it on Auto and it goes with what his roster does best.',
    'A scheme sets habits, like favorite formations and how often a team throws. It never decides more than about half the calls. The score, the clock and the down decide the rest.',
    'Offenses: ' + OFFENSES.map(([, n]) => n).join(', ') + '.',
    'Defenses: ' + DEFENSES.map(([, n]) => n).join(', ') + '.',
  ] },
  { icon: '🤖', title: 'Bot Coaches', rules: [
    'Every bot coach has his own personality. Some move picks for stars, some build through the draft, and some hardly ever trade.',
    'Every bot team also has a plan: win now, reloading or rebuilding. It comes from how good the team is, how old its best players are and what picks it has, and it\'s looked at again every week.',
    'Bots play by the same rules as everybody: the same cap, the same roster size and the same trade rules.',
    'Bot moves happen once a week, when the league moves on: filling empty roster spots during the season, putting players on the block, trading with each other, and sometimes making a coach an offer.',
    'A bot only takes a trade that helps its own plan, and it has to come out a little ahead. The commissioner sets how much.',
    'Bots keep their depth chart up to date, so the better player starts.',
  ] },
  { icon: '🎉', title: 'Fan Support', rules: [
    'Fan support goes from 1 to 100% and shows how much a town believes in its team.',
    'Fans remember the last 3 seasons, and the latest one counts most. A season is graded on its record, how big the wins were, and how far the team got in the playoffs.',
    'This season counts more with every game, and after about 8 it counts most.',
    'Years of winning buy patience: one bad season only dents it. After a losing season, it takes about a full season to win them back.',
    'Win streaks, Craft Bowl titles, a talented roster and a new coach all help a little.',
    'It gets hard near the top. 100% takes a dynasty.',
  ] },
  { icon: '🏟️', title: 'Attendance', rules: [
    'Fan support decides most of it. The worst teams still fill about 20% of the stadium.',
    'Big occasions bring more people: at least about 47% for a rivalry, 58% for a special event, 85% for the playoffs and 88% for prime time. The Craft Bowl always sells out.',
    'A good team coming to town brings a few more people in.',
    'A game that reaches 95% full is a sellout.',
    'A fuller, louder stadium makes it harder on the visiting team (see Home Field and the Crowd).',
  ] },
  { icon: '📺', title: 'TV and Prime Time', rules: [
    'Four games a week are in prime time: Thursday, Saturday, Sunday and Monday night. The rest are day games.',
    'When a schedule is made, each week\'s best matchup goes to Sunday night, the next best to Monday night, then Thursday and Saturday. The commissioner can move them.',
    'Day games are on the home team\'s network: FOX for the Overworld and CBS for the Nether.',
    'Player of the Game: every player\'s stats turn into one score, with a little extra for the winning team. It\'s usually a skill player. A defender needs a huge day, like two interceptions.',
  ] },
  { icon: '🔐', title: 'Coach Accounts', rules: [
    'There\'s no sign-up. The commissioner picks every coach and sends him a one-time passcode for his team.',
    'A passcode works once, and it runs out 7 days after the day it was made, at 11:59 PM Eastern.',
    'The username comes with it: "coach" and his name. The commissioner can change it.',
    'A coach makes his own password. Nobody else can see it, not even the commissioner.',
  ] },
  { icon: '⚖️', title: 'The Commissioner', rules: [
    'He runs the calendar, starts the games, and approves signings, draft picks, gear changes and number changes.',
    'He can veto or accept any trade offer that\'s still waiting for an answer.',
    'He can change the league rules on his Desk, like the salary cap, the trade deadline or how long quarters are. A change is the same for all 16 teams, and the numbers in this Rulebook change with it.',
    'A game keeps the rules it kicked off with, even if one changes while it\'s on.',
    `He can't change how a game turns out. Results are final, and all he can do during one is call a timeout or make a key play for a team.`,
    S('sandbox', false) === true || S('sandbox', 'false') === 'true' ? 'TEST mode is on right now. When it ends, the league goes back to how it was before.' : 'TEST mode lets him try things out. The site turns green, and when it ends the league goes back to how it was before.',
    'He can\'t move the league forward while a game is being played.',
    'He can take back the last offseason step if something went wrong, until the first real game of the season kicks off. He can\'t go back to an older season.',
  ] },
];

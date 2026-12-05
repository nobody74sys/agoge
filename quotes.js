// quotes.js
// Der englische Motivationsspruch des Tages (selbst formuliert, keine fremden Zitate).
//
// Auswahl: Tage seit einem festen Datum zählen, Rest bei Division durch die Anzahl.
// Dadurch gilt (Testfall T8):
//   - am selben Tag immer derselbe Spruch
//   - an zwei aufeinanderfolgenden Tagen nie derselbe Spruch
//   - nach QUOTES.length Tagen kam jeder Spruch genau einmal vor
// Braucht keyToUTC und DAY_MS aus streak.js.

const QUOTES = [
  'Show up today. That is the whole trick.',
  'The streak is not the goal. The person you become is.',
  'Do the small thing now, before the mind starts negotiating.',
  'Tired is a feeling. Done is a fact.',
  'One honest repetition beats ten imagined ones.',
  'You don\'t need a perfect day, only an unbroken one.',
  'Build the habit first. Motivation will catch up later.',
  'Today\'s effort is a letter to your future self.',
  'Start before you feel ready. Readiness comes from starting.',
  'The hard part is the first minute. Begin it.',
  'Strength is built quietly, one ordinary morning at a time.',
  'Keep the promise you made to yourself this morning.',
  'Comfort is a fine guest and a poor master.',
  'Do it badly if you must, but do it today.',
  'The calendar remembers what the mood forgets.',
  'Effort compounds. So does neglect.',
  'You are training for a life, not for a day.',
  'Win the morning and the day has a head start.',
  'Consistency is quiet. Results are loud.',
  'Make it easy to start and hard to skip.',
  'Nobody is watching. That is exactly why it counts.',
  'Five minutes of work beat an hour of planning to work.',
  'The body follows where the routine leads.',
  'Grit is just patience with a job to do.',
  'A good day is made of small, finished things.',
  'Let the habit carry you on the days you can\'t carry yourself.',
  'Rest if you need to. Quit never.',
  'Today is a brick. Lay it straight.',
  'Show the rain you are still going out.',
  'Repetition turns effort into ease.',
  'Be stubborn about the routine and flexible about the rest.',
  'A streak is a story you write one day at a time.',
  'Practice is how talent pays its rent.',
  'Do what you said you would do, even if only you heard it.',
  'The work is the reward. The check mark is the receipt.',
  'Courage is often just the next small step.',
  'Earn your evening by honoring your morning.',
  'Fall behind, then catch up. Never fall away.',
  'The Spartans trained daily, not when inspired.',
  'Sweat now, smile later.',
  'Habits are the quiet architects of a life.',
  'Today counts, even if nobody counts it but you.',
  'Make your future self grateful.',
  'Progress hides in boring repetitions.',
  'Your excuses are tired too. Leave them behind.',
  'Finish the small task and the big one gets smaller.',
  'Steady beats spectacular.',
  'Every morning is a fresh rep.',
  'Don\'t wait for the mood. Bring it.',
  'The plan is simple. Doing it is the training.',
  'Strong habits make hard days softer.',
  'Choose the effort you won\'t regret tonight.',
  'Discomfort is the price of growth. Pay it gladly.',
  'One more day on the chain.',
  'Keep going. Quietly, stubbornly, daily.',
  'Shape your days and they will shape you.',
  'Even a slow day moves you forward.',
  'Be the one who shows up.',
  'Repeat it long enough and it becomes who you are.',
  'Today is not too small to matter.',
  'Earn the rest. Then take it.',
  'A little every day is a lot every year.',
  'Train the will like a muscle: often, and with load.',
  'Now is a perfectly good time to begin.',
];

const QUOTE_EPOCH = '2026-01-01'; // fester Bezugstag für die Zählung

// Spruch für einen Tagesschlüssel "JJJJ-MM-TT"
function quoteForDay(day) {
  const daysSinceEpoch = Math.round((keyToUTC(day) - keyToUTC(QUOTE_EPOCH)) / DAY_MS);
  const index = ((daysSinceEpoch % QUOTES.length) + QUOTES.length) % QUOTES.length;
  return QUOTES[index];
}

/**
 * Lightweight Bot Personality & Dialogue Bank for Square One: Chess Craft.
 *
 * Pure data + random non-repeating selector invoked strictly from UI/game
 * events (never inside engine search or evaluation loops).
 */

import {BotId} from './chapterProgression';

export type BotQuipEvent =
  | 'matchStart'
  | 'botCapture'
  | 'playerBigCapture'
  | 'botCheck'
  | 'botWin'
  | 'playerWin'
  | 'draw'
  | 'undoBlocked';

type BotQuipPools = Partial<Record<BotQuipEvent, ReadonlyArray<string>>>;

export const BOT_DIALOGUE: Record<BotId, BotQuipPools> = {
  curious_novice: {
    matchStart: [
      'Hey! Ready for a chill game?',
      "Alright, let's see if I remember how the knight moves.",
      'Good luck—no promises on my opening!',
      "Wait—people at the club keep talking about the 'Carlsbad' structure. Why is Carl bad?",
    ],
    botCapture: [
      'Ooh, I think that was free!',
      "Wait, I can take that? Don't mind if I do.",
      'Hey, I actually spotted one!',
    ],
    playerBigCapture: [
      "Welp... I definitely didn't see that.",
      "Oops. Didn't need that piece anyway!",
      'Note to self: protect that next time.',
    ],
    botCheck: [
      "Check! Wait, that's check, right?",
      'Coming for the King!',
      'Ooh, shiny check!',
    ],
    botWin: [
      'Wait, I actually won?! Good game!',
      "Hey, beginner's luck! Rematch?",
    ],
    playerWin: [
      'Nice checkmate! You totally got me.',
      "Good game! I'm learning a lot.",
    ],
    draw: ['A draw! I\'ll take it—good game!'],
  },

  tactical_learner: {
    matchStart: [
      "Let's play! Hope you're ready for some tactics.",
      "I've been practicing my forks—watch out!",
      'Sharp game incoming. Good luck!',
    ],
    botCapture: [
      'Saw that tactic coming!',
      "Free material? I'm taking it.",
      'Boom—clean capture.',
    ],
    playerBigCapture: [
      'Whoa, nice find—missed that!',
      'Okay, okay, you got me there.',
      'Ouch! Time to counterattack.',
    ],
    botCheck: [
      'Check! Keeping the pressure on.',
      'Check! Running out of safe squares.',
      "Let's see how you get out of this check.",
    ],
    botWin: [
      'Checkmate! The tactics paid off—GG!',
      'Gotcha! Want to run it back?',
    ],
    playerWin: [
      'Great game! You out-calculated me.',
      'Respect—that was a clean finish.',
    ],
    draw: ['Hard-fought draw! Rematch?'],
  },

  club_challenger: {
    matchStart: [
      "Alright, let's play some real club chess.",
      'Hope you know your openings—good luck.',
      "Let's see what you've got tonight.",
    ],
    botCapture: [
      "Can't leave that hanging at the club.",
      "I'll gladly take that off the board.",
      'Thanks for the material.',
    ],
    playerBigCapture: [
      'Oof, walked right into that one.',
      'Good eye—I got a little greedy there.',
      'Alright, now I have to fight for it.',
    ],
    botCheck: [
      'Check. Watch that King safety.',
      'Putting a little pressure on your King.',
      "Check—let's see where you tuck the King.",
    ],
    botWin: [
      'Good game! Solid club battle.',
      "Checkmate—buy you a coffee and we'll go again?",
    ],
    playerWin: [
      'Well played! You earned that one.',
      'Nice game—caught me slipping in the middlegame.',
    ],
    draw: ['Fair draw. That was a real grind.'],
  },

  tournament_tactician: {
    matchStart: [
      "Clock's running. Let's see a clean game.",
      "Interesting choice. Let's test your preparation.",
      'No gimmicks—just solid chess.',
    ],
    botCapture: [
      "That's a structural concession.",
      "Precision matters. I'll take that.",
      'You left a loose piece on the board.',
    ],
    playerBigCapture: [
      'Sharp move. I underestimated that line.',
      "Accurate. Let's recalibrate.",
      "Well spotted—I'll need to defend carefully.",
    ],
    botCheck: [
      'Check. Your King is running out of squares.',
      'Tempo check.',
      'Forcing lines now.',
    ],
    botWin: [
      'Clean conversion. Good game.',
      "Checkmate. Let's review the endgame sometime.",
    ],
    playerWin: [
      'Impressive accuracy. Well played.',
      'You outplayed me in the critical position. GG.',
    ],
    draw: ['An accurate draw. Nothing left to squeeze.'],
  },

  strongest: {
    matchStart: [
      "You bringin' that opening to my table? Let's see it.",
      "Pull up a chair. Clock's tickin'.",
      'Show me what you got—no takebacks on the boardwalk.',
    ],
    botCapture: [
      'Forget about it—that piece is mine.',
      "Leave that sittin' out here, it's gonna walk away.",
      'Appreciate the donation, pal.',
    ],
    playerBigCapture: [
      "Whoa—alright, you've got some game. I'll give you that.",
      "Cute trick. Don't get comfortable.",
      'Okay, okay, nice grab. Time to lock in.',
    ],
    botCheck: [
      'Nice little castle you got there—mind if I open the h-file?',
      'Check. Watch that back rank, pal.',
      'Knock, knock—say hello to your King.',
    ],
    undoBlocked: [
      "What part of 'no takebacks' didn't you hear, pal?",
      'Touch-move on the boardwalk!',
      'Uh-uh—you let go of the piece, it stays.',
    ],
    botWin: [
      "That's the table, pal. Ready for a rematch?",
      'Checkmate. Better bring your A-game next time.',
      'Game over. Tell the club Tony says hi.',
    ],
    playerWin: [
      'Alright, alright—you actually took the table. Respect.',
      "Whoa, you got me! Don't go tellin' everyone at the club.",
      'Fair play. You earned that one.',
    ],
    draw: ['A draw? Alright, we split the pot. Run it back.'],
  },
};

/**
 * Picks a random flavor line for `(botId, event)`, guaranteeing the same line
 * is never chosen twice in a row whenever the pool contains more than 1 entry.
 */
export function pickBotQuip(
  botId: BotId,
  event: BotQuipEvent,
  lastLine?: string | null,
): string | null {
  const pool = BOT_DIALOGUE[botId]?.[event];
  if (!pool || pool.length === 0) return null;
  if (pool.length === 1) return pool[0];
  const candidates =
    lastLine && pool.includes(lastLine)
      ? pool.filter((line) => line !== lastLine)
      : pool;
  if (candidates.length === 0) return pool[0];
  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

/**
 * Lightweight Bot Personality & Dialogue Bank for Square One: Chess Craft.
 *
 * Pure data + random non-repeating selector invoked strictly from UI/game
 * events (never inside engine search or evaluation loops).
 */

import {BotId} from './chapterProgression';

export type BotQuipEvent =
  | 'matchStart'
  | 'blunderNudge'
  | 'playOn'
  | 'timeTrouble'
  | 'resignMate'
  | 'flagWin'
  | 'flagLoss'
  | 'botCapture'
  | 'playerBigCapture'
  | 'botCheck'
  | 'botDownMaterial'
  | 'endgameDrawOffer'
  | 'endgameDrawDeclined'
  | 'easterEggSideline'
  | 'easterEggLongEndgame'
  | 'easterEggFlankPawn'
  | 'easterEggSmithMorra'
  | 'easterEggMiddlegameCalc'
  | 'easterEggLloydBird'
  | 'easterEggLloydDutch'
  | 'easterEggLloydThreePawns'
  | 'easterEggLloydKingsGambit'
  | 'easterEggLloydMuzio'
  | 'easterEggLloydBdgRasa'
  | 'easterEggLloydLemberger'
  | 'botWin'
  | 'playerWin'
  | 'draw'
  | 'undoBlocked'
  | 'hintBlocked';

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
    botDownMaterial: [
      "Down a piece? Good, now it's a fair fight.",
      'You still gotta checkmate me, pal.',
      "Don't celebrate yet, kid—I've swindled worse than this.",
    ],
    easterEggFlankPawn: [
      'Nice little shelter you built over there.',
      "Let's crack open that h-file, pal.",
    ],
    undoBlocked: [
      "What part of 'no takebacks' didn't you hear, pal?",
      'Touch-move on the boardwalk!',
      'Uh-uh—you let go of the piece, it stays.',
    ],
    hintBlocked: [
      'No hints on the boardwalk, kid—trust your own eyes.',
      "Put the hint button away. You're playing Tony now.",
      'Not at my table—figure it out over the board.',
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

  diego: {
    matchStart: [
      "No stress tonight—if you hang a piece, I'll let you know.",
      'Just a friendly club game. Takebacks are always on the table.',
      "Let's get some good practice in—I've got your back on big blunders.",
    ],
    blunderNudge: [
      'Whoa, hold on—you sure about that one? Take it back if you want.',
      'Psst... might want to look at the board one more time before I move.',
      "Hey, it's club night, not a tournament. Hit Take it back—I won't tell Tony.",
      "I'm keeping my hands off the pieces for a second. Give that square another look.",
    ],
    playOn: [
      "Fair enough—maybe you see a sacrifice I don't!",
      'Alright, bold choice. Here we go.',
      'Playing it out? I respect it.',
    ],
    botCapture: [
      "I'll take that one—solid position.",
      'Snagging that piece, good battle so far.',
      "Nice try, but I've got that square covered.",
    ],
    playerBigCapture: [
      'Ooh, clean grab! Nice find.',
      'Haha, walked right into that one—well played.',
      "Good eye! That's what I like to see.",
    ],
    botCheck: [
      "Check—let's see how you defend this.",
      'Putting a little pressure on your King.',
      'Check! Watch the back rank.',
    ],
    easterEggSmithMorra: ['Hope you studied the Smith-Morra!'],
    easterEggMiddlegameCalc: [
      'My coach told me to keep the tension here...',
      'Alright, let me actually calculate this one.',
    ],
    botWin: [
      'Good game! Want to run it back and try a different line?',
      'Checkmate—you played a really solid match though.',
    ],
    playerWin: [
      'Awesome game! You totally earned that win.',
      "Nice checkmate! You're getting dangerous.",
    ],
    draw: ['Solid draw! Great sparring session.'],
  },

  richard: {
    matchStart: [
      "Good evening—let's have a solid game.",
      'Just practical chess tonight. Good luck.',
      "Nothing fancy—let's play a clean one.",
    ],
    timeTrouble: [
      'Oof, burned too much time in the middlegame—living on the 3-second delay now.',
      'Down under two minutes... gotta pick up the pace.',
      "Clock's getting low—time to rely on instinct.",
    ],
    flagWin: [
      'Looks like your flag fell—good battle! Ready for another?',
      'Time! Tough way to end a close game. Well played.',
    ],
    flagLoss: [
      'Ah, my flag dropped! Good game—you kept the pressure on.',
      "Out of time! Well played—I'll manage the clock better next round.",
    ],
    botCapture: [
      "I'll take that—just keeping it practical.",
      'Looks like that piece was loose.',
      'Clean capture. Moving on.',
    ],
    playerBigCapture: [
      'Good eye—I rushed that one.',
      'Fair enough, completely missed that.',
      "Well spotted. I'll have to fight back.",
    ],
    botCheck: [
      'Check. Keeping it simple.',
      'Check—just buying a little time on the clock.',
      "Check. Let's see where your King goes.",
    ],
    endgameDrawOffer: [
      "Looks like we're in for a long endgame—care to shake on a draw?",
      'Dead even from here. Want to split the point?',
    ],
    endgameDrawDeclined: ["Fair enough—let's play it out!"],
    easterEggSideline: [
      'Just keeping things practical.',
      'A little Tuesday-night sideline for you.',
    ],
    easterEggLongEndgame: [
      "Hope you've got time—I don't mind a 70-move grind.",
    ],
    resignMate: [
      "Ah, that's unstoppable—you saw that mate before I did. I resign, good game!",
      'Well played! I completely missed that mate. Good game!',
    ],
    botWin: [
      'Good game—thanks for the match.',
      'Checkmate. Solid battle, happy to play again.',
    ],
    playerWin: [
      'Well played—great finish!',
      'Nice game, you outplayed me there.',
    ],
    draw: ['Fair draw. Good practical game.'],
  },

  lloyd: {
    matchStart: [
      "Don't play the rating—play the position.",
      "Theory? Where we're going, we don't need theory.",
      'Welcome to the Unorthodox shelf. Hope you like f-pawns.',
    ],
    easterEggLloydBird: ["Prepped for 1. e4, didn't you?"],
    easterEggLloydDutch: ['No 1. e4? Alright, Classical Dutch it is.'],
    easterEggLloydThreePawns: [
      "Three pawns in the center—let's see if your setup holds!",
    ],
    easterEggLloydKingsGambit: [
      "From's Gambit? Surprise—welcome to the King's Gambit!",
    ],
    easterEggLloydMuzio: ['You can have the knight!'],
    easterEggLloydBdgRasa: [
      "You didn't think I'd leave the f-pawn at home just because I played 1. e4, did you?",
    ],
    easterEggLloydLemberger: [
      "Trying to Blackmar-Diemer *me*? Good luck—here's the Lemberger!",
    ],
    botCapture: [
      "I'll take that—built the capture logic myself, after all.",
      "Loose pieces drop off! (Check the Field Guide if you don't believe me.)",
      "Don't mind if I scoop that up.",
    ],
    playerBigCapture: [
      'Oof—walked right into that one. Good find!',
      "Alright, alright, you've been doing your tactics drills.",
      'Okay, now I actually have to focus.',
    ],
    botCheck: [
      'Check! Watch that diagonal.',
      'Putting a little pressure on the King.',
    ],
    botWin: [
      'Good game! Hope you studied the Bird drill in Chapter 12.',
      'GG! Unorthodox chess strikes again—rematch?',
    ],
    playerWin: [
      'Clean win! Looks like the student beat the app creator.',
      'Well played—you handled the offbeat stuff like a pro. GG!',
    ],
    draw: ["Hard-fought draw! I'll take it—run it back?"],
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

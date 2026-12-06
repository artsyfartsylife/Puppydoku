// What the critter says after a wrong guess.
// Easy: the puppy cheers you on from the 2nd miss in a level.
// Medium: the snake starts doubting you from the 2nd miss.
// Hard: the dragon gets rude from the 3rd miss. Rude, but clean.

export const TAUNT_FROM = { easy: 2, medium: 2, hard: 3 };

export const TAUNTS = {
  easy: [
    'You’ve got this. Every miss narrows it down.',
    'Good try! Now you know one more place it isn’t.',
    'Keep going, you’re closer than you think.',
    'Wrong spot, right attitude.',
    'Mistakes are just clues in disguise.',
    'Take a breath. The puppy is waiting for you.',
    'Every great solver misses sometimes.',
    'That square is crossed off. That’s progress!',
    'Nice try! Look at the rows again.',
    'You’re doing great. Keep sniffing around.',
    'Almost! The puppy is somewhere close.',
    'One less place to look. That’s a win.',
    'Don’t give up, the puppy believes in you.',
    'Slow and steady finds the puppy.',
    'Shake it off and try again!',
    'Guessing is how we learn.',
    'You’re getting warmer!',
    'Try a color with only a few spots left.',
    'Patience pays off. You’ll find it.',
    'That’s okay! Try a different row.',
    'Every miss makes the next guess smarter.',
    'You’re a puzzle pro in training.',
    'The puppy is wagging its tail for you.',
    'Keep at it. You’re figuring it out.',
    'Good effort! Check the corners again.',
    'You’ve solved harder things than this.',
    'Breathe, look, then tap.',
    'No worries, the puppy isn’t going anywhere.',
    'Brave guess! The next one’s yours.',
    'Little steps still get you there.',
  ],
  medium: [
    'Hmm. Are you sure you’re on Medium?',
    'Bold guess. Not a good one, but bold.',
    'Ssseriously? That’s where you looked?',
    'Maybe Easy was more your speed.',
    'I’m not saying you’re lost. I’m just hinting.',
    'Interesting strategy. Is it a strategy?',
    'Want to try thinking first?',
    'The rules are at the top, just so you know.',
    'Ssso close. Actually, not close at all.',
    'Are you guessing, or is this on purpose?',
    'I’ve seen eggs solve these faster.',
    'Wrong again. I’m starting to worry.',
    'You do know there’s a hint button, right?',
    'That’s a lot of red for one puzzle.',
    'Did you mean to tap that?',
    'I’ll pretend I didn’t see that.',
    'Brave of you to keep trying.',
    'Ssstill wrong. Impressive, in a way.',
    'Is your thumb doing this on its own?',
    'Maybe count the rows again. Slowly.',
    'Not your best moment.',
    'That was a disappointed hiss, by the way.',
    'I’d bite you, but you’re already struggling.',
    'Are you sure you’ve played this before?',
    'That square? Really? Okay.',
    'I’m not mad. Just a little confused.',
    'Your confidence is ssstunning. Your aim isn’t.',
    'Take your time. Clearly you need it.',
    'Even the X’s are judging you.',
    'So that’s how you’re going to play this.',
  ],
  hard: [
    'Wow. Did you pick that square with your elbow?',
    'I’ve roasted marshmallows smarter than you.',
    'Pathetic. Even my scales are embarrassed.',
    'Are you even looking at the board?',
    'That guess was so bad it put out my fire.',
    'Go back to Easy. The puppies miss you.',
    'I’ve seen rocks with better logic.',
    'Another miss? Is this a talent?',
    'I’d burn this board just to stop watching you.',
    'Your guesses are a crime against puzzles.',
    'Do you need a map? A compass? A brain?',
    'I yawned so hard I almost set you on fire.',
    'That was painful. For me. Mostly me.',
    'I live a thousand years and I’m wasting them on you.',
    'You call that a guess? I call it a cry for help.',
    'My grandma sleeps on gold and still solves faster.',
    'Even a lost knight wouldn’t miss this badly.',
    'Wrong. Shocking, truly.',
    'The X’s are winning, and they aren’t even trying.',
    'You’re not lost. You’re just bad at this.',
    'Please stop. The board has feelings.',
    'I’ve met sheep with sharper minds. I ate them.',
    'Was that a guess or a sneeze?',
    'Keep this up and I’ll nap on your treasure.',
    'How are you this confident and this wrong?',
    'Snore. Wake me when you get one right.',
    'That’s not a dragon’s spot. That’s a fool’s spot.',
    'You’d lose a staring contest with a wall.',
    'Even my smoke has better aim.',
    'Hard mode is for heroes. Who let you in?',
  ],
};

// Shuffled bags so lines don't repeat until the whole set is used,
// and never the same line twice in a row.
export class TauntBag {
  constructor(rnd = Math.random) {
    this.rnd = rnd;
    this.bags = {};
    this.last = {};
  }

  next(diff) {
    const all = TAUNTS[diff];
    if (!all) return '';
    let bag = this.bags[diff];
    if (!bag || !bag.length) {
      bag = all.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.rnd() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      if (bag.length > 1 && bag[bag.length - 1] === this.last[diff]) {
        [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
      this.bags[diff] = bag;
    }
    const i = bag.pop();
    this.last[diff] = i;
    return all[i];
  }
}

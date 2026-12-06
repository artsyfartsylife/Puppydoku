# Puppydoku

Play: https://artsyfartsylife.github.io/Puppydoku/

A calm logic puzzle for iPhone: find one puppy in every row, every column and every color. Puppies never touch, not even at a corner.

- Tap a square to mark an ✕. Double-tap to place a puppy: right shows the puppy, wrong turns the square red.
- Press and slide to mark several ✕s at once.
- Unlimited guesses and hints. 200 levels each in Easy, Medium and Hard; every level has exactly one answer.
- Easy hunts puppies, Medium hunts snakes that strike when found, Hard hunts dragons that breathe fire.
- Each difficulty has its own music: soft piano on Easy, eerie on Medium, dark heavy metal on Hard.
- Miss too often and the critter speaks up: the puppy cheers you on (from the 2nd miss), the snake doubts you (2nd miss), the dragon gets rude (3rd miss). The line fades on its own.

## Credits

Piano sounds: Salamander Grand Piano by Alexander Holm, used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The notes in `sounds/` are a few recorded notes from it, trimmed and saved as MP3.

Music: pieces written for this game. Easy: Sunny Porch, Nap Time, Puddle Walk, Evening Lamp. Medium: Hollow Log, Creaky Stairs, Cold Cellar. Hard: Scorched Keep, Ash Wings, Lava Pit.

Medium and Hard music also use these recordings, trimmed and saved as MP3 in `sounds/` (files starting `s_` and `m_`):
- Guitar strings (made into distorted power chords for this game) and a crash cymbal: OLPC Berklee sound library (Berklee College of Music for One Laptop per Child), used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), via the Tone.js audio collection.
- Kick, snare, hi-hat and tom, tubular bell, gong, bowed vibraphone, glockenspiel, bowed wine glass and bowed cymbal: [Versilian Community Sample Library](https://github.com/sgossner/VCSL) by Versilian Studios, CC0 (public domain). Puppy, snake and dragon art drawn for this game.

## Development

- `npm test` runs the tests (Node 22).
- `npm run levels` rebuilds `js/levels.js`.

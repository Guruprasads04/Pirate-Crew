// The story, puzzles and mystery for "The Curse of the Sunken Compass".
// Each chapter is a list of steps; a step completes when all its objectives are done.

const suspects = [
  { id: 'sam', name: 'Salty Sam', title: 'the Cook', emoji: '🍳', alibi: 'Has a peg leg. Was stirring fish stew all night — smells like it, too.' },
  { id: 'grimsby', name: 'First Mate Grimsby', title: 'the Grumpy', emoji: '💍', alibi: 'Lost his silver ring during the storm. Very grumpy about it.' },
  { id: 'polly', name: 'Polly', title: 'the Parrot', emoji: '🦜', alibi: 'Says "Pieces of eight!" ...and sometimes sounds EXACTLY like the Captain.' },
  { id: 'whiskers', name: 'Mister Whiskers', title: 'the Ship Cat', emoji: '🐈', alibi: 'Sleeps 20 hours a day. Sharp claws. Hates water.' },
];

const clues = {
  log: {
    title: 'The Night Log',
    text: 'The ship\'s log says: "Midnight — CAPTAIN ORDERS: turn NORTH, toward the reefs!" ...but the Captain was snoring in their cabin all night. Someone can copy the Captain\'s voice!',
  },
  compass: {
    title: 'The Sabotaged Compass',
    text: 'Inside the compass box: a hidden lodestone (a magnet!) that makes the needle spin. Around it — tiny scratches in groups of three. Too small for a cat\'s paw... more like tiny claws that GRIP.',
  },
  bottle: {
    title: 'Message in a Bottle',
    text: '"To my feathered little spy — keep whispering false orders. Lead the fools to MY lighthouse and their treasure is mine. — Morgana, the Sea Witch"',
  },
  ring: {
    title: 'Grimsby\'s Lost Ring',
    text: 'Grimsby\'s silver ring, tangled high in the crow\'s nest — where Sam\'s peg leg could never climb and the cat never goes. Stuck in it: one bright GREEN FEATHER.',
  },
};

const riddles = {
  storm: {
    title: 'Star Chart — The Whispering Storm',
    q: 'The compass spins wildly! The old star chart reads:\n"When the storm sings and the needle lies, sail to where the sun says its goodbyes."',
    options: ['North', 'East', 'West', 'South'],
    answer: 2,
    needsHelm: true,
  },
  fog: {
    title: 'Star Chart — Fog of Lies',
    q: 'Three lighthouses blink through the fog. Two are the Sea Witch\'s tricks.\n"The honest light never sings to lure you — it shines green and silent, like a sleeping sea."',
    options: ['Red light, with bells ringing', 'Green light, silent', 'White light, with a sweet song'],
    answer: 1,
    needsHelm: true,
  },
  reef: {
    title: 'Star Chart — Teeth of the Reef',
    q: 'Rocks ahead like a dragon\'s teeth!\n"Count the masts upon your ship, then take that many from four. The gap with that number is your door."',
    options: ['Gap 1', 'Gap 2', 'Gap 3'],
    answer: 1, // our ship has 2 masts -> 4-2 = 2
    needsHelm: true,
  },
};

const chapters = [
  {
    title: 'Chapter 1 — Setting Sail from Barnacle Bay',
    steps: [
      {
        weather: 'calm',
        story: [
          { who: 'Narrator', text: 'Barnacle Bay, dawn. A battered map has surfaced — the way to the Sunken Compass, a treasure that can find ANYTHING its owner desires.' },
          { who: 'Captain', text: 'Crew! Load the supplies and we sail for the Isle of Echoes!' },
          { who: 'Polly the Parrot', text: 'SQUAWK! Pieces of eight! Pieces of eight!' },
        ],
        objectives: [{ type: 'collect', kind: 'crate', count: 4, label: 'Load 4 supply crates (anyone)' }],
      },
      { story: [{ who: 'Narrator', text: 'The sails fill with wind. Barnacle Bay shrinks behind you...' }], objectives: [{ type: 'sail', duration: 8, label: 'Sail out of the bay' }] },
      {
        story: [
          { who: 'First Mate Grimsby', text: 'Captain! Why did you order us NORTH last night? We nearly hit the reefs!' },
          { who: 'Captain', text: '...I gave no such order. Find the ship\'s log!' },
        ],
        objectives: [{ type: 'clue', clue: 'log' }],
      },
    ],
  },
  {
    title: 'Chapter 2 — The Whispering Storm',
    steps: [
      {
        weather: 'storm',
        story: [
          { who: 'Narrator', text: 'Black clouds roll in. Lightning cracks. The wind seems to... whisper.' },
          { who: 'Navigator', text: 'The compass is spinning in circles! I\'ll need the old star chart!' },
          { who: 'Builder', text: 'The hull\'s springing leaks! Grab me hammer!' },
        ],
        objectives: [
          { type: 'repair', count: 4, every: 5 },
          { type: 'riddle', riddle: 'storm' },
        ],
      },
      {
        weather: 'calm',
        story: [{ who: 'Navigator', text: 'The storm passes... but a compass doesn\'t just break. Someone check the compass box!' }],
        objectives: [{ type: 'clue', clue: 'compass' }],
      },
    ],
  },
  {
    title: 'Chapter 3 — The Kraken\'s Toll',
    steps: [
      {
        weather: 'calm',
        story: [
          { who: 'Narrator', text: 'The sea goes still. Too still. Bubbles rise around the ship...' },
          { who: 'Soldier', text: 'TENTACLES! Man the cannons!' },
        ],
        objectives: [
          { type: 'battle', enemy: 'kraken', name: 'the Kraken', hp: 12, attackEvery: 6 },
        ],
      },
      {
        story: [{ who: 'Narrator', text: 'TWIST! The Kraken sinks away... and coughs up a glass bottle onto the deck. It wasn\'t attacking — it was trying to WARN you.' }],
        objectives: [{ type: 'clue', clue: 'bottle' }],
      },
      {
        weather: 'calm',
        story: [{ who: 'Navigator', text: 'The Kraken\'s thrashing pushed us toward the reef! I need the chart again!' }],
        objectives: [{ type: 'riddle', riddle: 'reef' }, { type: 'repair', count: 2, every: 6 }],
      },
    ],
  },
  {
    title: 'Chapter 4 — Fog of Lies',
    steps: [
      {
        weather: 'fog',
        story: [
          { who: 'Narrator', text: 'A thick green fog swallows the ship. Out of it sails a GHOST SHIP, its cannons glowing.' },
          { who: 'A voice like the Captain\'s', text: 'Crew! Sail toward the singing light! Trust me!' },
          { who: 'Captain', text: 'THAT WASN\'T ME! Navigator — find the true light! Soldiers — sink that ghost!' },
        ],
        objectives: [
          { type: 'battle', enemy: 'ghost', name: 'the Ghost Ship', hp: 10, attackEvery: 7 },
          { type: 'riddle', riddle: 'fog' },
        ],
      },
      {
        weather: 'fog',
        story: [{ who: 'First Mate Grimsby', text: 'Something shiny is caught up in the rigging... is that MY RING?!' }],
        objectives: [{ type: 'clue', clue: 'ring' }],
      },
    ],
  },
  {
    title: 'Chapter 5 — The Captain\'s Call',
    steps: [
      {
        weather: 'night',
        story: [
          { who: 'Narrator', text: 'The fog lifts. The Isle of Echoes glows on the horizon. But a traitor is still aboard.' },
          { who: 'Captain', text: 'Everyone to the Mystery Board. Study the clues. Tell me who it is — I make the final call.' },
        ],
        objectives: [{ type: 'accuse' }],
      },
      {
        branch: {
          right: {
            weather: 'night',
            story: [
              { who: 'Polly the Parrot', text: '...SQUAWK! Sorry! SORRY! The Sea Witch cursed me! She made me whisper fake orders!' },
              { who: 'Narrator', text: 'Naming the traitor breaks the curse! Polly glows... and points a wing: the "Isle of Echoes" is really MORGANA\'S LIGHTHOUSE. She rises from the waves, furious!' },
            ],
            objectives: [{ type: 'battle', enemy: 'witch', name: 'Morgana the Sea Witch', hp: 14, attackEvery: 7 }],
          },
          wrong: {
            weather: 'storm',
            story: [
              { who: 'A voice like the Captain\'s', text: 'Wrong, wrong, WRONG! Pieces of eight!' },
              { who: 'Narrator', text: 'Polly flaps away with the map in her beak, straight to the Sea Witch! Morgana rises from the waves, stronger than ever!' },
            ],
            objectives: [{ type: 'battle', enemy: 'witch', name: 'Morgana the Sea Witch (EMPOWERED)', hp: 18, attackEvery: 6 }],
          },
        },
      },
      {
        weather: 'calm',
        story: [{ who: 'Narrator', text: 'Morgana shatters into sea foam! On the lighthouse steps sits a barnacled chest...' }],
        objectives: [{ type: 'collect', kind: 'chest', count: 1, label: 'Open the treasure chest!' }],
      },
    ],
  },
];

const endings = {
  good: {
    title: 'THE REAL TREASURE',
    text: 'Inside the chest: the Sunken Compass! It doesn\'t point north — it points to whatever you want most. The crew holds it up... and the needle swings around and points at the CREW ITSELF. Polly, free at last, becomes the ship\'s official Assistant Navigator. Squawk!',
  },
  bittersweet: {
    title: 'TREASURE... MOSTLY',
    text: 'You won the Compass — but you blamed the wrong shipmate. Polly, now free of the curse, lands on the Captain\'s hat and whispers: "It was me. Sorry." The crew forgives her... and the accused demands a VERY big apology dinner. Play again to catch the true traitor!',
  },
};

const enemyDamage = { kraken: 7, ghost: 6, witch: 8, rocks: 8 };

module.exports = { suspects, clues, riddles, chapters, endings, enemyDamage, culprit: 'polly' };

// MISSIONS — three per stamp card. scope 'run' must happen inside one run; 'total' adds up across runs.
// stat names match the run statistics in game/sim.js.
export const STAMP_CARDS = [
  [ { stat: 'glides', goal: 2, scope: 'total', start: 1, text: 'Glide with the koi 2 times' },
    { stat: 'links', goal: 5, scope: 'total', start: 2, text: 'Trigger Kindred Link 5 times' },
    { stat: 'score', goal: 12000, scope: 'run', text: 'Score 12,000 in one run' } ],
  [ { stat: 'cats', goal: 6, scope: 'total', text: 'Leap over 6 sleeping cats' },
    { stat: 'coins', goal: 200, scope: 'run', text: 'Bring home 200 coins in one run' },
    { stat: 'nearMiss', goal: 15, scope: 'total', text: 'Have 15 near misses' } ],
  [ { stat: 'districts', goal: 3, scope: 'run', text: 'Reach the Touge in one run' },
    { stat: 'slides', goal: 40, scope: 'total', text: 'Slide 40 times' },
    { stat: 'roofs', goal: 8, scope: 'total', text: 'Land on 8 rooftops' } ],
  [ { stat: 'links', goal: 3, scope: 'run', text: 'Link 3 times in one run' },
    { stat: 'distance', goal: 1500, scope: 'run', text: 'Run 1,500 m without stopping' },
    { stat: 'powerups', goal: 12, scope: 'total', text: 'Pick up 12 power-ups' } ],
  [ { stat: 'districts', goal: 4, scope: 'run', text: 'Climb to the Shrine Steps' },
    { stat: 'linkCoins', goal: 60, scope: 'run', text: 'Collect 60 coins in a single link' },
    { stat: 'coins', goal: 1500, scope: 'total', text: 'Gather 1,500 coins together' } ],
  [ { stat: 'score', goal: 30000, scope: 'run', text: 'Score 30,000 in one run' },
    { stat: 'cards', goal: 2, scope: 'total', text: 'Find 2 holo cards on the road' },
    { stat: 'cats', goal: 20, scope: 'total', text: 'Leap over 20 sleeping cats' } ],
];
// After the written cards run out, the last ones repeat with bigger goals.
export function cardAt(n) {
  if (n < STAMP_CARDS.length) return STAMP_CARDS[n];
  const k = 1 + Math.floor((n - STAMP_CARDS.length) / 3) * 0.5 + 0.5, f = v => Math.round(v * k / 10) * 10, c = v => f(v).toLocaleString('en-US');
  return [
    [ { stat: 'score', goal: f(30000), scope: 'run', text: `Score ${c(30000)} in one run` }, { stat: 'links', goal: f(20), scope: 'total', text: `Trigger Kindred Link ${c(20)} times` }, { stat: 'nearMiss', goal: f(40), scope: 'total', text: `Have ${c(40)} near misses` } ],
    [ { stat: 'distance', goal: f(2400), scope: 'run', text: `Run ${c(2400)} m in one go` }, { stat: 'glides', goal: f(10), scope: 'total', text: `Glide with the koi ${c(10)} times` }, { stat: 'slides', goal: f(80), scope: 'total', text: `Slide ${c(80)} times` } ],
    [ { stat: 'coins', goal: f(400), scope: 'run', text: `Bring home ${c(400)} coins in one run` }, { stat: 'roofs', goal: f(20), scope: 'total', text: `Land on ${c(20)} rooftops` }, { stat: 'cats', goal: f(30), scope: 'total', text: `Leap over ${c(30)} sleeping cats` } ],
  ][(n - STAMP_CARDS.length) % 3];
}
export const CARD_REWARD = { omamori: 1, daruma: 1, multiplier: 1 };

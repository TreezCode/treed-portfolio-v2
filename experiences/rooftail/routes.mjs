// Recordings at the game's fixed 120 Hz. Each interval includes its first tick
// and excludes the last. The replay has no access to world or player state.
function record(length, jumps, dashes, coast, left = []) {
  const inside = (ranges, n) => ranges.some(([a, b]) => n >= a && n < b)
  return Array.from({ length }, (_, n) => ({
    dir: inside(coast, n) ? 0 : inside(left, n) ? -1 : 1,
    jump: jumps.includes(n),
    held:
      jumps.some((j) => n >= j && n < j + 51) && !jumps.includes(n + 1) && !jumps.includes(n + 2),
    dash: dashes.includes(n),
  }))
}

// Kick up the shaft, turn back for the letter, then cross the lift and
// use the new feather to reach the upper track.
const grotto = record(
  1547,
  [51, 160, 341, 380, 434, 557, 670, 766, 910, 1002, 1165, 1206, 1306, 1417],
  [170, 604, 802, 1340, 1451, 1496],
  [
    [381, 508],
    [629, 740],
    [1210, 1255],
  ],
  [[518, 629]]
)

// Start at the lift after the grotto. Turn left for the postbox letter
// above the low roofs, then use the feather again to reach the high gate.
const town = record(
  769,
  [325, 371, 646, 692],
  [],
  [
    [320, 445],
    [735, 769],
  ],
  [[0, 320]]
)

// Brake over the letter, chain two rings, ride the lift, then let the
// updraft carry the fox high enough for the last crossing.
const orchard = record(
  1255,
  [44, 87, 242, 446, 638, 678, 790, 832, 1129],
  [468, 505, 538, 1156, 1201],
  [
    [250, 305],
    [680, 730],
    [957, 1000],
  ]
)

// Dash right through the first bell, double jump left through the second,
// then cross from its roof to the third. Face left for the final letter.
const crown = record(
  1070,
  [182, 317, 364, 517, 563],
  [197, 422, 648],
  [[703, 1070]],
  [
    [208, 432],
    [660, 703],
  ]
)

const routes = { grotto, town, orchard, crown }
export default routes

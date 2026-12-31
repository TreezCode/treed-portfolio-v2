// Li et al., supplementary Table S2(a). Each row is one imagined phrase.
// Rows are the true labels, columns the model's answers in the same order.
// These are cross-validation predictions, separate from the 750 held-out trials.
export const phrases = ['Hello', 'Help me', 'Stop', 'Thank you', 'Yes'] as const
export const predictions = [
  [660, 116, 81, 99, 94],
  [97, 697, 77, 83, 96],
  [83, 63, 715, 91, 98],
  [79, 85, 101, 695, 90],
  [109, 81, 99, 85, 676],
] as const

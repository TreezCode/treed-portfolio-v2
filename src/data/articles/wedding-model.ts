// This miniature character model belongs to the article. No OpenAI weights or outputs.
// Each pass visits the two sentences from left to right. A position and a letter
// together make a feature. Slot 0 is a shared bias. Unseen characters have no weight.
export const examples = ['My name is Moon.', 'Your name is Shadow.']
const alphabet = Array.from(new Set(examples.join('')))
const context = 13
const learningRate = 0.05
const saves = [1, 4, 16, 32, 128]
type Weights = Float64Array[]

function features(text: string) {
  const slots = [0]
  Array.from(text.slice(-context))
    .reverse()
    .forEach((letter, position) => {
      const index = alphabet.indexOf(letter)
      if (index !== -1) slots.push(1 + position * alphabet.length + index)
    })
  return slots
}

function next(weights: Weights, slots: number[]) {
  const scores = alphabet.map((_, index) =>
    Math.exp(slots.reduce((sum, slot) => sum + weights[slot][index], 0))
  )
  const total = scores.reduce((a, b) => a + b, 0)
  return scores.map((score) => score / total)
}

function learn() {
  const weights = Array.from(
    { length: 1 + context * alphabet.length },
    () => new Float64Array(alphabet.length)
  )
  const stages: { passes: number; weights: Weights }[] = []
  for (let passes = 1; passes <= saves[saves.length - 1]; passes++) {
    for (const line of examples) {
      for (let j = 0; j < line.length; j++) {
        const slots = features(line.slice(0, j))
        const probabilities = next(weights, slots)
        for (const slot of slots) {
          for (let k = 0; k < alphabet.length; k++) {
            const target = alphabet[k] === line[j] ? 1 : 0
            weights[slot][k] += learningRate * (target - probabilities[k])
          }
        }
      }
    }
    if (saves.includes(passes)) stages.push({ passes, weights: weights.map((row) => row.slice()) })
  }
  return stages
}

const snapshots = learn()
export const passes = snapshots.map((s) => s.passes)

export function complete(age: number, beginning: string) {
  const snapshot = snapshots[age]
  let result = ''
  let chance = 0
  while (result.length < 9 && !result.endsWith('.')) {
    const distribution = next(snapshot.weights, features(beginning + result))
    const best = Math.max(...distribution)
    if (!result) chance = Math.round(best * 100)
    result += alphabet[distribution.indexOf(best)]
  }
  return { result, chance }
}

import { clubhouse } from './midnight'
export const hallArt = '/portfolio/arcade/' + (clubhouse ? 'hall' : 'three')
export const doorArt = '/portfolio/arcade/entry'
const waiting = new Map<string, Promise<string | null>>()

// A browser may expose naturalWidth after decoding just the first rows of WebP.
// Never put that partial image behind the swinging doors or the live light layer.
export function decodeArt(path: string, priority: 'high' | 'low' = 'high') {
  const prior = waiting.get(path)
  if (prior) return prior
  const image = new Image()
  image.fetchPriority = priority
  image.src = path
  const ready = (
    image.decode
      ? image.decode()
      : new Promise<void>((resolve, reject) => {
          image.onload = () => resolve()
          image.onerror = reject
          if (image.complete && image.naturalWidth) resolve()
        })
  ).then(
    () => path,
    () => {
      waiting.delete(path)
      return null
    }
  )
  waiting.set(path, ready)
  return ready
}
export function scout() {
  void decodeArt(doorArt + '-first.webp', 'low')
  void decodeArt(hallArt + '-first.webp', 'low')
}

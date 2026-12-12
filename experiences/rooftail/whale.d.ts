// The same classic script runs in the offline bundle and the treehouse window.
export {}
declare global {
  interface Window {
    drawWhale?: (context: CanvasRenderingContext2D, time: number, stage: number, still: boolean) => void
  }
}

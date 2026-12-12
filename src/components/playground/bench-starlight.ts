import { BufferAttribute, BufferGeometry, CanvasTexture, SRGBColorSpace } from 'three'
import { PALETTES } from './bench-config'

const TAU = Math.PI * 2

/** Fixed astrolabe on the instrument face. This texture is part of every PNG capture. */
export function makeDial(width: number, height: number, pixelRatio: number) {
  const canvas = document.createElement('canvas')
  const resolution = Math.min(pixelRatio, 2048 / Math.max(width, height))
  canvas.width = Math.max(1, Math.round(width * resolution))
  canvas.height = Math.max(1, Math.round(height * resolution))
  const paper = canvas.getContext('2d')
  if (!paper) throw new Error('Could not draw the Geometry Bench dial')
  const { bg, line, secondary, ink } = PALETTES.starlight
  paper.fillStyle = bg
  paper.fillRect(0, 0, canvas.width, canvas.height)
  paper.translate(canvas.width / 2, canvas.height / 2)
  const radius = Math.min(canvas.width, canvas.height) * 0.46
  const wash = paper.createRadialGradient(0, 0, 0, 0, 0, radius * 1.2)
  wash.addColorStop(0, '#193847')
  wash.addColorStop(0.68, '#092330')
  wash.addColorStop(1, bg)
  paper.fillStyle = wash
  paper.fillRect(-canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height)
  // Deterministic scatter, with a soft margin where the dial meets the stage.
  let n = 714
  const sample = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
  for (let i = 0; i < Math.min(560, (width * height) / 680); i++) {
    const x = (sample() - 0.5) * canvas.width
    const y = (sample() - 0.5) * canvas.height
    const star = sample()
    const size = resolution * (0.3 + star ** 4 * 0.95)
    const fade = Math.min(1, (canvas.height / 2 - Math.abs(y)) / (16 * resolution))
    paper.globalAlpha = (0.24 + star ** 3 * 0.53) * fade
    paper.fillStyle = i % 3 ? ink : secondary
    paper.beginPath()
    paper.arc(x, y, size, 0, TAU)
    paper.fill()
    if (star > 0.965 && Math.hypot(x, y) > radius) {
      paper.globalAlpha = 0.56 * fade
      paper.fillRect(x - size * 3.5, y - 0.4 * size, size * 7, size * 0.8)
      paper.fillRect(x - 0.4 * size, y - size * 3.5, size * 0.8, size * 7)
    }
  }
  paper.lineWidth = resolution * 0.8
  paper.strokeStyle = line
  for (const scale of [0.94, 1]) {
    paper.beginPath()
    paper.globalAlpha = scale === 1 ? 0.48 : 0.22
    paper.arc(0, 0, radius * scale, 0, TAU)
    paper.stroke()
  }
  paper.fillStyle = line
  for (let i = 0; i < 120; i++) {
    const major = i % 10 === 0
    paper.beginPath()
    paper.globalAlpha = major ? 0.85 : 0.41
    paper.moveTo(0, -radius)
    paper.lineTo(0, -radius * (major ? 0.945 : 0.982))
    paper.stroke()
    if (i % 30 === 0) {
      paper.beginPath()
      paper.moveTo(0, -radius * 1.047)
      paper.lineTo(radius * 0.015, -radius)
      paper.lineTo(0, -radius * 0.918)
      paper.lineTo(-radius * 0.015, -radius)
      paper.fill()
    }
    paper.rotate(TAU / 120)
  }
  const dial = new CanvasTexture(canvas)
  dial.colorSpace = SRGBColorSpace
  return dial
}

/**
 * Extrude the actual 3D segments into narrow ribbons in camera space. The
 * fragment shader paints the core and halo together, including in exports.
 * Old palettes keep their original line rasterization.
 */
export function makeFilaments(segments: Float32Array) {
  const positions = new Float32Array(segments.length * 2)
  const along = new Float32Array(positions.length)
  const sides = new Float32Array(positions.length / 3)
  const indices = new Uint16Array(segments.length)
  for (let i = 0; i < segments.length; i += 6) {
    const vertex = (i / 6) * 4
    const a = segments.subarray(i, i + 3)
    const b = segments.subarray(i + 3, i + 6)
    for (let j = 0; j < 4; j++) {
      const p = (vertex + j) * 3
      positions.set(j < 2 ? a : b, p)
      along[p] = b[0] - a[0]
      along[p + 1] = b[1] - a[1]
      along[p + 2] = b[2] - a[2]
      sides[vertex + j] = j % 2 ? -1 : 1
    }
    indices.set([vertex, vertex + 1, vertex + 2, vertex + 2, vertex + 1, vertex + 3], i)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions, 3))
  geometry.setAttribute('along', new BufferAttribute(along, 3))
  geometry.setAttribute('sideSign', new BufferAttribute(sides, 1))
  geometry.setIndex(new BufferAttribute(indices, 1))
  return geometry
}

export const threadVertex = `
  attribute vec3 along;
  attribute float sideSign;
  uniform float scale;
  uniform float phase;
  varying float offset;
  varying float gleam;
  void main() {
    vec4 point = modelViewMatrix * vec4(position, 1.);
    vec2 tangent = (modelViewMatrix * vec4(along, 0.)).xy;
    vec2 normal = vec2(-tangent.y, tangent.x) / max(length(tangent), .00001);
    offset = sideSign * 6.;
    point.xy += normal * offset * scale;
    gl_Position = projectionMatrix * point;
    // Light sweeps along the sculpture and freezes with the viewing angle.
    float ray = dot(position.xy / max(length(position.xy), .001), vec2(cos(phase), sin(phase)));
    gleam = pow(abs(ray), 44.);
  }
`

export const threadFragment = `
  uniform vec3 tint;
  uniform float strength;
  varying float offset;
  varying float gleam;
  void main() {
    float d = abs(offset);
    float core = 1. - smoothstep(.08, 1.05, d);
    float haze = exp(-.57 * d) * .19;
    float light = strength * (core + haze) * (.78 + .55 * gleam);
    gl_FragColor = vec4(tint, light);
    #include <colorspace_fragment>
  }
`

export const starVertex = `
  uniform float uPixelRatio;
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    gl_PointSize = uPixelRatio * 44.;
  }
`

export const starFragment = `
  void main() {
    vec2 p = abs(gl_PointCoord - .5) * 2.;
    float r = length(p);
    float crossLight = exp(-min(p.x, p.y) * 55. - max(p.x, p.y) * 5.);
    float core = 1. - smoothstep(.058, .137, r);
    float halo = exp(-5. * r);
    vec3 color = mix(vec3(1., .61, .17), vec3(1., .96, .82), core);
    gl_FragColor = vec4(color, core + halo * .86 + crossLight);
  }
`

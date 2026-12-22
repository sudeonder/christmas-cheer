// The terminal's snow: one frame of cells for a Raster the size of the window.
// A frame is a pure function of how far the snow has fallen, so nothing is kept
// between frames but that number.

const DEFAULT_COLOR = 0x01000000
const SPACE = 0x20
// Flakes for each 1,000 cells of window, per snow level.
const DENSITY = [0, 6, 10, 16, 26]
// Near flakes are bright and quick, far ones dim and slow.
const KINDS = [
  { glyph: 0x2a, color: 0xffffff, speed: 1 }, // *
  { glyph: 0xb7, color: 0xc8d4de, speed: 0.7 }, // middle dot
  { glyph: 0x2e, color: 0x8a98a5, speed: 0.45 }, // .
]

function hash(value: number): number {
  let h = Math.imul(value ^ 0x9e3779b9, 0x85ebca6b)
  h ^= h >>> 13
  h = Math.imul(h, 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

let blank = new Uint32Array(0)
let frame = new Uint32Array(0)

/** Base64 of `columns * rows` cells, as a Raster's `cells` takes them. */
export function snowCells(columns: number, rows: number, level: number, fallen: number): string {
  const size = columns * rows * 3
  if (blank.length !== size) {
    blank = new Uint32Array(size)
    for (let i = 0; i < size; i += 3) {
      blank[i] = SPACE
      blank[i + 1] = DEFAULT_COLOR
      blank[i + 2] = DEFAULT_COLOR
    }
    frame = new Uint32Array(size)
  }
  frame.set(blank)

  const count = Math.round((columns * rows * (DENSITY[level] ?? 0)) / 1000)
  for (let i = 0; i < count; i += 1) {
    const kind = KINDS[i % KINDS.length]!
    const drift = Math.round(Math.sin(fallen * 0.15 + i))
    const x = (((hash(i * 2 + 1) % columns) + drift) % columns + columns) % columns
    const y = Math.floor((hash(i * 2 + 2) % rows) + fallen * kind.speed) % rows
    const at = (y * columns + x) * 3
    frame[at] = kind.glyph
    frame[at + 1] = kind.color
  }

  const bytes = new Uint8Array(frame.buffer, frame.byteOffset, frame.byteLength) as Uint8Array & {
    toBase64(): string
  }
  return bytes.toBase64()
}

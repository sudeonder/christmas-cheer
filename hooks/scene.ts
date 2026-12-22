// The desktop and mobile backdrop: one SVG, animated with CSS alone.
// A winter night, or a snowy morning in the light theme: snow falls in three layers, pines full of lights stand
// on snowy hills, a girl and a boy hold hands under them, and a string of
// lights hangs along the top.

const W = 1600
const H = 1000

// Seconds the nearest layer takes to cross the picture, per snow level.
const FALL_SECONDS = [0, 34, 20, 12, 7]
// Flakes per layer (far, middle, near), per snow level.
const FLAKES = [
  [0, 0, 0],
  [12, 10, 8],
  [20, 17, 13],
  [30, 25, 20],
  [44, 36, 30],
]
const BULBS = ['#ff5a5f', '#ffc94d', '#4fd39a', '#5cb3ff', '#ff8ad1']
const TWINKLES = 4

// A small seeded generator, so the scene is the same on every draw.
function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const n = (value: number): string => String(Math.round(value * 10) / 10)

// Lights are gathered by twinkle, so a whole layer of them is four animated
// groups however many bulbs it holds.
type Lights = { lit: boolean; groups: string[]; count: number }

const newLights = (lit: boolean): Lights => ({
  lit,
  groups: Array.from({ length: TWINKLES }, () => ''),
  count: 0,
})

function addLight(lights: Lights, x: number, y: number, r: number): void {
  const color = BULBS[lights.count % BULBS.length]
  const slot = (lights.count * 3 + 1) % TWINKLES
  lights.count += 1
  const at = `cx="${Math.round(x)}" cy="${Math.round(y)}"`
  lights.groups[slot] += lights.lit
    ? `<circle ${at} r="${n(r * 2.8)}" fill="${color}" fill-opacity=".2"/><circle ${at} r="${n(r)}" fill="${color}"/>`
    : `<circle ${at} r="${n(r)}" fill="${color}" opacity=".3"/>`
}

function drawLights(lights: Lights): string {
  return lights.groups
    .map((group, slot) => (lights.lit ? `<g class="glow g${slot}">${group}</g>` : `<g>${group}</g>`))
    .join('')
}

function snow(level: number): string {
  const counts = FLAKES[level] ?? FLAKES[0]!
  const near = FALL_SECONDS[level] ?? 0
  if (near === 0) {
    return ''
  }
  const random = seeded(2512)
  const layers = [
    { id: 'far', radius: 1.6, spread: 1, opacity: 0.55, slow: 1.8, sway: 9 },
    { id: 'mid', radius: 2.6, spread: 1.2, opacity: 0.75, slow: 1.35, sway: 7 },
    { id: 'near', radius: 3.8, spread: 2, opacity: 0.95, slow: 1, sway: 5 },
  ]
  let out = ''
  layers.forEach((layer, index) => {
    let flakes = ''
    const count = counts[index] ?? 0
    for (let i = 0; i < count; i += 1) {
      const r = layer.radius + random() * layer.spread
      flakes += `<circle cx="${n(random() * W)}" cy="${n(random() * H)}" r="${n(r)}"/>`
    }
    // The twin one picture-height above makes the loop seamless.
    out +=
      `<g class="sway" style="animation-duration:${layer.sway}s">` +
      `<g class="fall" style="animation-duration:${n(near * layer.slow)}s">` +
      `<g id="snow-${layer.id}" class="flake" opacity="${layer.opacity}">${flakes}</g>` +
      `<use href="#snow-${layer.id}" y="-${H}"/>` +
      `</g></g>`
  })
  return out
}

function star(x: number, y: number, size: number, lit: boolean): string {
  let points = ''
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? size : size * 0.45
    const angle = (Math.PI / 5) * i - Math.PI / 2
    points += `${n(x + radius * Math.cos(angle))},${n(y + radius * Math.sin(angle))} `
  }
  const halo = lit ? `<circle class="gold" cx="${n(x)}" cy="${n(y)}" r="${n(size * 1.7)}" fill-opacity="0.2"/>` : ''
  return `${halo}<polygon class="gold" points="${points.trim()}"/>`
}

function tree(x: number, base: number, h: number, lights: Lights): string {
  const w = h * 0.62
  // Each tier: half-width, the y of its foot and the y of its tip.
  const tiers = [
    { half: w * 0.5, foot: base - h * 0.1, tip: base - h * 0.55 },
    { half: w * 0.39, foot: base - h * 0.36, tip: base - h * 0.78 },
    { half: w * 0.27, foot: base - h * 0.6, tip: base - h },
  ]
  let out = `<rect class="trunk" x="${n(x - h * 0.04)}" y="${n(base - h * 0.12)}" width="${n(h * 0.08)}" height="${n(h * 0.14)}"/>`
  tiers.forEach((tier, index) => {
    out += `<polygon class="${index % 2 === 0 ? 'pine' : 'pine-2'}" points="${n(x - tier.half)},${n(tier.foot)} ${n(x + tier.half)},${n(tier.foot)} ${n(x)},${n(tier.tip)}"/>`
    // A cap of snow on the tip, with a ragged lower edge.
    const d = (tier.foot - tier.tip) * 0.3
    const y = tier.tip + d
    const s = tier.half * 0.3
    out += `<polygon class="cap" points="${n(x)},${n(tier.tip)} ${n(x + s)},${n(y)} ${n(x + s * 0.55)},${n(y - d * 0.22)} ${n(x + s * 0.15)},${n(y + d * 0.12)} ${n(x - s * 0.3)},${n(y - d * 0.2)} ${n(x - s)},${n(y)}"/>`
  })
  // Strings of lights: drooping rows across every tier, so the tree is full.
  const bulb = Math.max(2.4, h * 0.014)
  const spacing = Math.max(17, h * 0.08)
  tiers.forEach(tier => {
    for (const part of [0.5, 0.74, 0.95]) {
      const reach = tier.half * part * 0.86
      const rowY = tier.tip + (tier.foot - tier.tip) * part - bulb * 1.5
      const count = Math.max(2, Math.round((reach * 2) / spacing) + 1)
      for (let i = 0; i < count; i += 1) {
        const u = count === 1 ? 0.5 : i / (count - 1)
        const droop = h * 0.022 * (1 - (2 * u - 1) ** 2)
        addLight(lights, x - reach + reach * 2 * u, rowY + droop - h * 0.022, bulb)
      }
    }
  })
  out += star(x, base - h - h * 0.02, h * 0.06, lights.lit)
  return out
}

function garland(lit: boolean): string {
  const span = 200
  const top = 40
  const sag = 160
  const lights = newLights(lit)
  let wire = `M0 ${top}`
  let sockets = ''
  for (let x0 = 0; x0 < W; x0 += span) {
    wire += ` Q${x0 + span / 2} ${top + sag} ${x0 + span} ${top}`
    for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      const x = x0 + span * t
      const y = top + 2 * t * (1 - t) * sag
      sockets += `<rect class="socket" x="${n(x - 3)}" y="${n(y - 1)}" width="6" height="7" rx="1"/>`
      addLight(lights, x, y + 14, 8)
    }
  }
  return `<path class="wire" d="${wire}"/>${sockets}${drawLights(lights)}`
}

function nightStars(): string {
  const random = seeded(7)
  let out = ''
  for (let i = 0; i < 46; i += 1) {
    out += `<circle cx="${n(random() * W)}" cy="${n(random() * 620)}" r="${n(0.8 + random() * 1.2)}"/>`
  }
  return `<g class="night-star">${out}</g>`
}

// Two little storybook figures in pyjamas, drawn around the girl's feet at
// (0, 0): flat shapes, dot eyes and a smile. The girl is a brunette with long
// hair and cherries on her pyjamas; the boy has wavy hair that almost reaches
// his shoulders, round glasses and yellow dots on his. They hold hands.
const SKIN = '#f4cfae'
const INK = '#3a2a22'
const FACE =
  `<circle cx="0" cy="-96" r="15" fill="${SKIN}"/>` +
  `<circle cx="-5.5" cy="-96" r="1.8" fill="${INK}"/><circle cx="5.5" cy="-96" r="1.8" fill="${INK}"/>` +
  `<circle cx="-9.5" cy="-90.5" r="3" fill="#f29a9a" fill-opacity="0.6"/><circle cx="9.5" cy="-90.5" r="3" fill="#f29a9a" fill-opacity="0.6"/>` +
  `<path d="M-4 -89.5 Q0 -85.5 4 -89.5" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>`

const GLASSES =
  `<g fill="#ffffff" fill-opacity="0.18" stroke="${INK}" stroke-width="1.4">` +
  `<circle cx="-5.8" cy="-96" r="4.8"/><circle cx="5.8" cy="-96" r="4.8"/></g>` +
  `<path d="M-1 -96.4 Q0 -97.6 1 -96.4 M-10.6 -96.6 L-14.6 -98 M10.6 -96.6 L14.6 -98" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`

// Pyjamas: a top, two trouser legs and slippers in one cloth.
function pyjamas(cloth: string, trim: string, slippers: string, hem: number): string {
  return (
    `<rect x="-11" y="-36" width="9.5" height="31" fill="${cloth}"/><rect x="1.5" y="-36" width="9.5" height="31" fill="${cloth}"/>` +
    `<rect x="-11" y="-8" width="9.5" height="3" fill="${trim}"/><rect x="1.5" y="-8" width="9.5" height="3" fill="${trim}"/>` +
    `<rect x="-13.5" y="-6" width="12.5" height="6" rx="3" fill="${slippers}"/><rect x="1" y="-6" width="12.5" height="6" rx="3" fill="${slippers}"/>` +
    `<path d="M-13 -79 L13 -79 L${hem} -34 L${-hem} -34 Z" fill="${cloth}"/>` +
    `<rect x="${-hem}" y="-37" width="${hem * 2}" height="3.5" rx="1.5" fill="${trim}"/>` +
    `<path d="M-6 -80 L0 -72 L6 -80 Z" fill="${trim}"/>`
  )
}

// Where the print goes: across the top, then down each trouser leg.
const PRINT_SPOTS = [
  [-7, -72], [7, -70], [0, -63], [-10, -58], [9, -56], [-2, -50], [-12, -45], [6, -44], [13, -47],
  [-6, -28], [6, -24], [-7, -16], [6, -13],
]

const CHERRIES = PRINT_SPOTS.map(
  ([x = 0, y = 0]) =>
    `<path d="M${n(x - 1.9)} ${n(y + 0.6)} Q${x} ${n(y - 4)} ${n(x + 1.9)} ${n(y + 0.6)}" fill="none" stroke="#2f8a4f" stroke-width="0.8"/>` +
    `<circle cx="${n(x - 1.9)}" cy="${n(y + 1.6)}" r="1.9" fill="#d81e36"/><circle cx="${n(x + 1.9)}" cy="${n(y + 1.6)}" r="1.9" fill="#d81e36"/>`,
).join('')

const DOTS = PRINT_SPOTS.map(([x = 0, y = 0]) => `<circle cx="${x}" cy="${y}" r="2.1" fill="#ffd84d"/>`).join('')

const GIRL =
  // long brown hair, down her back
  `<path d="M-17 -100 Q-23 -66 -19 -44 Q-10 -40 0 -42 Q10 -40 19 -44 Q23 -66 17 -100 Z" fill="#7a4a2b"/>` +
  pyjamas('#fde8ec', '#f29ab0', '#f29ab0', 17) +
  CHERRIES +
  `<path d="M-12 -75 L-23 -52" stroke="#fde8ec" stroke-width="8" stroke-linecap="round"/>` +
  `<circle cx="-24" cy="-49" r="4.6" fill="${SKIN}"/>` +
  `<path d="M12 -75 L29 -53" stroke="#fde8ec" stroke-width="8" stroke-linecap="round"/>` +
  FACE +
  // her fringe, and two locks falling in front of her shoulders
  `<path d="M-15.8 -97 A15.8 15.8 0 0 1 15.8 -97 Q8 -106 0 -104 Q-8 -106 -15.8 -97 Z" fill="#7a4a2b"/>` +
  `<path d="M-15.8 -99 Q-20 -80 -15 -62 Q-11 -66 -12 -82 Z" fill="#7a4a2b"/>` +
  `<path d="M15.8 -99 Q20 -80 15 -62 Q11 -66 12 -82 Z" fill="#7a4a2b"/>`

const BOY =
  // wavy hair behind his head, almost to the shoulders
  `<path d="M-17 -102 Q-23 -95 -19 -90 Q-24 -85 -19 -81 Q-17 -77 -12 -80 L12 -80 Q17 -77 19 -81 Q24 -85 19 -90 Q23 -95 17 -102 Z" fill="#c08a45"/>` +
  pyjamas('#3b5fa8', '#2b4780', '#e9b949', 15) +
  DOTS +
  `<path d="M-12 -75 L-29 -53" stroke="#3b5fa8" stroke-width="8" stroke-linecap="round"/>` +
  `<path d="M12 -75 L24 -52" stroke="#3b5fa8" stroke-width="8" stroke-linecap="round"/>` +
  `<circle cx="25" cy="-49" r="4.6" fill="${SKIN}"/>` +
  FACE +
  GLASSES +
  // the waves on top, and a curl by each cheek
  `<path d="M-16 -97 A16 16 0 0 1 16 -97 Q12 -104 7 -100 Q3 -106 -2 -101 Q-7 -106 -11 -101 Q-14 -102 -16 -97 Z" fill="#c08a45"/>` +
  `<path d="M-16 -99 Q-21 -93 -17 -89 Q-21 -85 -16 -82 Q-12 -84 -14 -89 Q-12 -93 -14 -97 Z" fill="#c08a45"/>` +
  `<path d="M16 -99 Q21 -93 17 -89 Q21 -85 16 -82 Q12 -84 14 -89 Q12 -93 14 -97 Z" fill="#c08a45"/>`

function children(x: number, y: number, scale: number): string {
  return (
    `<g transform="translate(${x} ${y}) scale(${scale})">` +
    `<ellipse cx="30" cy="1" rx="52" ry="6" fill="#0a1420" fill-opacity="0.25"/>` +
    `<g>${GIRL}</g>` +
    `<g transform="translate(60 0)">${BOY}</g>` +
    // their joined hands
    `<circle cx="30" cy="-51" r="5.2" fill="${SKIN}"/>` +
    `</g>`
  )
}

const NIGHT = `
.sky-top{stop-color:#04080e}
.sky-foot{stop-color:#0d1b29}
.hill-far{fill:#14263a}
.hill-near{fill:#1d3348}
.pine{fill:#17482f}
.pine-2{fill:#123c27}
.cap{fill:#b7c8d6}
.trunk{fill:#3f2d20}
.gold{fill:#ffcf4a}
.flake{fill:#eef4f8}
.wire{fill:none;stroke:#1a2c25;stroke-width:3}
.socket{fill:#2a4035}
.night-star{fill:#ffffff;opacity:0.6}
`

const DAY = `
.sky-top{stop-color:#c9ddec}
.sky-foot{stop-color:#edf3f8}
.hill-far{fill:#dde9f2}
.hill-near{fill:#ffffff}
.pine{fill:#2f7d57}
.pine-2{fill:#286d4c}
.cap{fill:#ffffff}
.trunk{fill:#7a5a3c}
.gold{fill:#f2b632}
.flake{fill:#ffffff;stroke:#8dafc9;stroke-width:1.2}
.wire{fill:none;stroke:#47665a;stroke-width:3}
.socket{fill:#47665a}
.night-star{opacity:0}
`

const MOTION = `
.fall{animation:fall linear infinite}
.sway{animation:sway ease-in-out infinite alternate}
.glow{animation:glow ease-in-out infinite alternate}
.g0{animation-duration:2.8s}
.g1{animation-duration:3.6s;animation-delay:-1.2s}
.g2{animation-duration:4.2s;animation-delay:-2.4s}
.g3{animation-duration:3.2s;animation-delay:-0.6s}
@keyframes fall{from{transform:translateY(0)}to{transform:translateY(${H}px)}}
@keyframes sway{from{transform:translateX(-16px)}to{transform:translateX(16px)}}
@keyframes glow{from{opacity:0.45}to{opacity:1}}
`

const built = new Map<string, string>()

/** The whole scene for a snow level (0 to 4), the lights lit or not, by night or by day. */
export function scene(level: number, lit: boolean, isLight = false): string {
  const key = `${level}:${lit}:${isLight}`
  const kept = built.get(key)
  if (kept !== undefined) {
    return kept
  }
  const far = newLights(lit)
  const farTrees =
    tree(330, 905, 230, far) +
    tree(640, 900, 160, far) +
    tree(1010, 898, 180, far) +
    tree(1310, 900, 250, far)
  const front = newLights(lit)
  const frontTrees = tree(130, 955, 400, front) + tree(1480, 950, 430, front)
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>${isLight ? DAY : NIGHT}${MOTION}</style>` +
    `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop class="sky-top" offset="0"/><stop class="sky-foot" offset="1"/></linearGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>` +
    nightStars() +
    `<path class="hill-far" d="M0 880 Q400 820 800 872 T1600 860 V${H} H0 Z"/>` +
    farTrees +
    drawLights(far) +
    `<path class="hill-near" d="M0 930 Q300 880 700 925 T1600 915 V${H} H0 Z"/>` +
    frontTrees +
    drawLights(front) +
    children(338, 916, 1.2) +
    garland(lit) +
    snow(level) +
    `</svg>`
  built.set(key, svg)
  return svg
}

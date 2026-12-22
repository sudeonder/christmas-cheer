import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, ThemeSetArgs, Timer } from 'claude-code'

import { makeColors } from './make-colors.js'
import { scene } from './scene'
import { snowCells } from './terminal-snow'

const LEVELS = ['off', 'gentle', 'steady', 'brisk', 'blizzard'] as const
const DEFAULT_LEVEL = 2
const TOP_LEVEL = LEVELS.length - 1
const BULBS = ['#e5484d', '#f5b83d', '#3fb27f', '#4a9fe8']
const SAVED = 'settings'
const HELP =
  'Try /snow-faster, /snow-slower, /lights, /snow-theme light, /snow-theme dark, or /snow with off, gentle, steady, brisk, blizzard, hide or show.'

const snow = atom({ plugin: 'christmas-cheer', key: 'snow' } as const, DEFAULT_LEVEL)
const lights = atom({ plugin: 'christmas-cheer', key: 'lights' } as const, true)
const isLight = atom({ plugin: 'christmas-cheer', key: 'isLight' } as const, false)
const isBandHidden = atom({ plugin: 'christmas-cheer', key: 'isBandHidden' } as const, false)

const ROLES = { accent: '#1f7a4d', danger: '#c0392b', success: '#2e8b57', warning: '#b7821b', pro: '#7d5ba6' }

// A pine forest at midnight.
const night = makeColors({
  label: 'Christmas cheer',
  only: 'dark',
  roles: ROLES,
  dark: {
    gray: {
      anchors: {
        'surface-0': '#060c13',
        'surface-1': '#0b141d',
        'surface-2': '#101b26',
        'surface-3': '#131f2b',
        'text-primary': '#e9f1f4',
        'text-secondary': '#c3d1d8',
        'text-muted': '#a3b4bc',
      },
    },
  },
})

// The same forest on a snowy morning.
const day = makeColors({
  label: 'Christmas cheer',
  only: 'light',
  roles: ROLES,
  light: {
    gray: {
      anchors: {
        'surface-0': '#e3ecf3',
        'surface-1': '#edf3f8',
        'surface-2': '#f7fafc',
        'text-primary': '#16242c',
        'text-secondary': '#3b4c56',
        'text-muted': '#55666f',
      },
    },
  },
})

const NIGHT_LOOK: ThemeSetArgs = { colors: night.theme, backdrop: { scene: 'snowfall' } }
const DAY_LOOK: ThemeSetArgs = { colors: day.theme, backdrop: { scene: 'snowfall' } }

const clampLevel = (value: number): number =>
  Math.min(TOP_LEVEL, Math.max(0, Math.round(value)))

const levelName = (level: number): string => LEVELS[clampLevel(level)] ?? 'steady'

// What the terminal's snow is drawn from between redraws.
let field = { columns: 0, rows: 0, level: 0 }
let fallen = 0
let timer: Timer | undefined
let draws = 0

// Remembers the choices for the next session; the session goes on without it.
async function save($: EngineInterface): Promise<void> {
  try {
    await $.store.set(SAVED, {
      snow: await read($, snow),
      lights: await read($, lights),
      isLight: await read($, isLight),
    })
  } catch (error) {
    $.ui.log(`christmas-cheer could not save its settings: ${String(error)}`)
  }
}

type Saved = { snow?: unknown; lights?: unknown; isLight?: unknown } | undefined

async function load($: EngineInterface): Promise<Saved> {
  try {
    return (await $.store.get(SAVED)) as Saved
  } catch {
    return undefined
  }
}

async function setLevel($: EngineInterface, to: (now: number) => number): Promise<number> {
  let level = DEFAULT_LEVEL
  await update($, snow, now => {
    level = clampLevel(to(now ?? DEFAULT_LEVEL))
    return level
  })
  await save($)
  return level
}

async function toggleLights($: EngineInterface): Promise<boolean> {
  let lit = true
  await update($, lights, now => {
    lit = !(now ?? true)
    return lit
  })
  await save($)
  return lit
}

// `on` or `off` sets the lights; anything else flips them.
async function switchLights($: EngineInterface, word: string): Promise<string> {
  const now = await read($, lights)
  const lit = word === 'on' ? true : word === 'off' ? false : !now
  if (lit !== now) {
    await toggleLights($)
  }
  return lit ? 'Lights on.' : 'Lights off.'
}

async function applyLook($: EngineInterface): Promise<void> {
  try {
    await $.theme.set((await read($, isLight)) ? DAY_LOOK : NIGHT_LOOK)
  } catch (error) {
    $.ui.log(`christmas-cheer could not set its look: ${String(error)}`)
  }
}

// `light` or `dark` sets the theme; anything else flips it.
async function switchTheme($: EngineInterface, word: string): Promise<string> {
  const now = await read($, isLight)
  const light = word === 'light' || word === 'day' ? true : word === 'dark' || word === 'night' ? false : !now
  if (light !== now) {
    await update($, isLight, () => light)
    await save($)
    await applyLook($)
  }
  return light ? 'Theme: light, a snowy morning.' : 'Theme: dark, a winter night.'
}

function tick($: EngineInterface): void {
  const { columns, rows, level } = field
  if (columns === 0 || rows === 0 || level === 0) {
    return
  }
  // Rows the nearest flakes fall in one tick, per level.
  fallen += [0, 0.1, 0.2, 0.4, 0.8][level] ?? 0.2
  $.ui
    .blit({ requestId: 'site:underlay', key: 'snow', cells: snowCells(columns, rows, level, fallen), columns, rows })
    .catch(() => {})
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'snow',
      description: 'Christmas cheer: make it snow faster or slower, or switch the lights',
      argumentHint: '[faster|slower|off|gentle|steady|brisk|blizzard|lights|hide|show]',
    })

    await $.command.register({
      name: 'snow-faster',
      description: 'Christmas cheer: make it snow faster',
    })
    await $.command.register({
      name: 'snow-slower',
      description: 'Christmas cheer: make it snow slower',
    })
    await $.command.register({
      name: 'lights',
      description: 'Christmas cheer: switch the lights on or off',
      argumentHint: '[on|off]',
    })

    await $.command.register({
      name: 'snow-theme',
      description: 'Christmas cheer: switch between the light and the dark theme',
      argumentHint: '[light|dark]',
    })

    const saved = await load($)
    if (typeof saved?.snow === 'number' && Number.isFinite(saved.snow)) {
      const level = clampLevel(saved.snow)
      await update($, snow, () => level)
    }
    if (typeof saved?.lights === 'boolean') {
      const lit = saved.lights
      await update($, lights, () => lit)
    }

    if (typeof saved?.isLight === 'boolean') {
      const light = saved.isLight
      await update($, isLight, () => light)
    }

    await applyLook($)

    // Only a terminal draws the underlay the timer repaints.
    if (e.surface === 'terminal') {
      timer?.cancel()
      timer = $.clock.every(200, () => tick($))
    }

    return next(e)
  })

  on('command.run', { command: 'snow' }, async ($, e) => {
    const word = e.args.trim().toLowerCase()
    const named = (LEVELS as readonly string[]).indexOf(word)
    let text: string

    if (word === 'faster' || word === 'more' || word === '+') {
      text = `Snow: ${levelName(await setLevel($, now => now + 1))}.`
    } else if (word === 'slower' || word === 'less' || word === '-') {
      text = `Snow: ${levelName(await setLevel($, now => now - 1))}.`
    } else if (word === 'on') {
      text = `Snow: ${levelName(await setLevel($, now => (now === 0 ? DEFAULT_LEVEL : now)))}.`
    } else if (named !== -1) {
      text = `Snow: ${levelName(await setLevel($, () => named))}.`
    } else if (word === 'lights' || word === 'lights on' || word === 'lights off') {
      text = await switchLights($, word.slice(7))
    } else if (word === 'light' || word === 'dark') {
      text = await switchTheme($, word)
    } else if (word === 'hide') {
      await update($, isBandHidden, () => true)
      text = 'Controls hidden. /snow show brings them back.'
    } else if (word === 'show') {
      await update($, isBandHidden, () => false)
      text = 'Controls shown.'
    } else {
      const lit = (await read($, lights)) ? 'on' : 'off'
      text = `Snow: ${levelName(await read($, snow))}. Lights: ${lit}. ${HELP}`
    }

    return { text, isTextDisplayOnly: true as const }
  })

  on('command.run', { command: 'snow-faster' }, async $ => {
    const level = await setLevel($, now => now + 1)
    const text = level === TOP_LEVEL ? 'Snow: blizzard. That is as fast as it goes.' : `Snow: ${levelName(level)}.`

    return { text, isTextDisplayOnly: true as const }
  })

  on('command.run', { command: 'snow-slower' }, async $ => {
    const level = await setLevel($, now => now - 1)
    const text = level === 0 ? 'Snow: off. /snow-faster starts it again.' : `Snow: ${levelName(level)}.`

    return { text, isTextDisplayOnly: true as const }
  })

  on('command.run', { command: 'snow-theme' }, async ($, e) => {
    const text = await switchTheme($, e.args.trim().toLowerCase())

    return { text, isTextDisplayOnly: true as const }
  })

  on('command.run', { command: 'lights' }, async ($, e) => {
    const text = await switchLights($, e.args.trim().toLowerCase())

    return { text, isTextDisplayOnly: true as const }
  })

  // Desktop and mobile: the snowy scene behind the conversation.
  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    if (e.props.plugin !== 'christmas-cheer') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const level = clampLevel(await read($, snow))
    const lit = await read($, lights)
    const light = await read($, isLight)

    return (
      <Svg
        source={scene(level, lit, light)}
        alt="Snow falling over pine trees under a string of Christmas lights"
        isInteractive
      />
    )
  })

  // Terminal: snow falling in the blank cells of the fullscreen window.
  on('ui.render', { component: 'Underlay' }, async ($, e, next) => {
    if (e.surface !== 'terminal') {
      return next(e)
    }
    const level = clampLevel(await read($, snow))
    const columns = Math.min(512, Math.max(1, e.props.columns))
    const rows = Math.min(256, Math.max(1, e.props.rows))
    field = { columns, rows, level }
    const { Box, Raster } = $.ui.resolve(e)

    if (level === 0) {
      return <Box />
    }

    return <Raster key="snow" columns={columns} rows={rows} cells={snowCells(columns, rows, level, fallen)} />
  })

  // Every surface: a row of controls above the prompt.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isBandHidden))) {
      return next(e)
    }
    const level = clampLevel(await read($, snow))
    const lit = await read($, lights)
    const { Box, Button, Text } = $.ui.resolve(e)
    draws += 1

    const controls = (
      <Box gap="sm" alignItems="center">
        <Button key="slower" label="Slower" onPress={() => setLevel($, now => now - 1)} />
        <Button key="faster" label="Faster" onPress={() => setLevel($, now => now + 1)} />
        <Button key="lights" label={lit ? 'Lights off' : 'Lights on'} onPress={() => toggleLights($)} />
        <Button key="hide" label="Hide" role="dismiss" onPress={() => update($, isBandHidden, () => true)} />
      </Box>
    )

    if (e.surface === 'terminal') {
      // The string of lights shifts one bulb along each time the row is drawn.
      return (
        <Box gap="sm" alignItems="center">
          <Text>
            {'🎄 '}
            {BULBS.concat(BULBS).map((_, index) => (
              <Text color={BULBS[(index + draws) % BULBS.length]} dimColor={!lit}>
                {'● '}
              </Text>
            ))}
            {'🎄'}
          </Text>
          <Text dimColor>snow: {levelName(level)}</Text>
          {controls}
        </Box>
      )
    }

    return (
      <Box gap="sm" alignItems="center" justifyContent="space-between">
        <Text>
          🎄 Snow: {levelName(level)} · Lights: {lit ? 'on' : 'off'}
        </Text>
        {controls}
      </Box>
    )
  })
}

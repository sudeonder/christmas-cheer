import { expect, test } from 'claude-code/testing'

const RUN = { origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } } as const

const BAND = {
  plugin: 'christmas-cheer',
  component: 'AbovePrompt',
  requestId: 'band',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 10,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 10 },
    view: {},
  },
} as const

test('the controls change the snow, on every surface', async ($, on) => {
  on('command.register', () => ({ value: { command: 'snow' } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('theme.set', () => ({ value: { isDrawn: true, requestId: 'look' } }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop', 'vscode', 'mobile'] as const) {
    await $.command.run({ ...RUN, command: 'snow', args: 'steady' })
    const ui = await $.ui.mount({ ...BAND, surface })

    expect((await ui.find({ type: 'Text', text: /steady/ }))?.text).toMatch(/steady/)
    await ui.press({ key: 'faster' })
    expect((await ui.find({ type: 'Text', text: /brisk/ }))?.text).toMatch(/brisk/)
    await ui.press({ key: 'slower' })
    await ui.press({ key: 'slower' })
    expect((await ui.find({ type: 'Text', text: /gentle/ }))?.text).toMatch(/gentle/)
    await ui.unmount()
  }
})

test('/snow sets a level by name and stops at the ends', async ($, on) => {
  on('store.set', () => ({ value: undefined }))

  expect((await $.command.run({ ...RUN, command: 'snow', args: 'blizzard' })).text).toBe('Snow: blizzard.')
  expect((await $.command.run({ ...RUN, command: 'snow', args: 'faster' })).text).toBe('Snow: blizzard.')
  expect((await $.command.run({ ...RUN, command: 'snow', args: 'off' })).text).toBe('Snow: off.')
  expect((await $.command.run({ ...RUN, command: 'snow', args: 'slower' })).text).toBe('Snow: off.')
  expect((await $.command.run({ ...RUN, command: 'snow', args: 'lights' })).text).toBe('Lights off.')
})

test('the short commands step the snow and switch the lights', async ($, on) => {
  on('store.set', () => ({ value: undefined }))

  expect((await $.command.run({ ...RUN, command: 'snow', args: 'steady' })).text).toBe('Snow: steady.')
  expect((await $.command.run({ ...RUN, command: 'snow-faster', args: '' })).text).toBe('Snow: brisk.')
  expect((await $.command.run({ ...RUN, command: 'snow-slower', args: '' })).text).toBe('Snow: steady.')
  expect((await $.command.run({ ...RUN, command: 'lights', args: 'off' })).text).toBe('Lights off.')
  expect((await $.command.run({ ...RUN, command: 'lights', args: 'off' })).text).toBe('Lights off.')
  expect((await $.command.run({ ...RUN, command: 'lights', args: '' })).text).toBe('Lights on.')
})

test('/snow-theme switches between the light and the dark look', async ($, on) => {
  const looks: unknown[] = []
  on('store.set', () => ({ value: undefined }))
  on('theme.set', (_, e) => {
    looks.push(e)

    return { value: { isDrawn: true, requestId: 'look' } }
  })

  expect((await $.command.run({ ...RUN, command: 'snow-theme', args: 'light' })).text).toMatch(/light/)
  expect((await $.command.run({ ...RUN, command: 'snow-theme', args: 'light' })).text).toMatch(/light/)
  expect((await $.command.run({ ...RUN, command: 'snow-theme', args: '' })).text).toMatch(/dark/)
  expect(looks.length).toBe(2)
})

test('the backdrop is a scene the desktop draws', async ($, on) => {
  const ui = await $.ui.mount({
    plugin: 'christmas-cheer',
    component: 'Backdrop',
    requestId: 'backdrop',
    surface: 'desktop',
    props: { scene: 'snowfall', plugin: 'christmas-cheer', glass: false },
  })

  expect((await ui.find({ type: 'Svg' }))?.type).toBe('Svg')
  await ui.unmount()
})

test('the terminal underlay is a raster the size of the window', async ($, on) => {
  const ui = await $.ui.mount({
    plugin: 'christmas-cheer',
    component: 'Underlay',
    requestId: 'site:underlay',
    surface: 'terminal',
    props: { columns: 120, rows: 40, isWorking: false, view: {} },
  })

  expect((await ui.find({ type: 'Raster' }))?.type).toBe('Raster')
  await ui.unmount()
})

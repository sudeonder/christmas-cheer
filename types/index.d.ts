declare module 'claude-code' {
  interface PluginState {
    'christmas-cheer': {
      /** How hard it snows: 0 (off) to 4 (blizzard). */
      snow: number
      /** Whether the string lights are lit. */
      lights: boolean
      /** Whether the light theme, a snowy morning, is on. */
      isLight: boolean
      /** Whether the row of controls above the prompt is hidden. */
      isBandHidden: boolean
    }
  }
}

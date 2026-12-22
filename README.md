# christmas-cheer 🎄

A cozy Christmas look for Claude Code: falling snow, pine trees on snowy hills and a string of twinkling lights, with controls for how fast it snows.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install christmas-cheer --marketplace sudeonder/christmas-cheer
```

Answer `y` to add the marketplace, then press Enter to pick a scope.

From a shell:

```bash
claude plugin install christmas-cheer --marketplace sudeonder/christmas-cheer
```

In the desktop app, where `/plugin` does not run: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `sudeonder/christmas-cheer`, then **Add plugin**.

To switch it off and on again:

```bash
claude plugin disable christmas-cheer
```

```bash
claude plugin enable christmas-cheer
```

## What you get

- **In the desktop and mobile apps:** a winter night behind the conversation: pines full of twinkling lights on snowy hills, a girl and a boy in pyjamas holding hands under them, a garland of lights along the top and three layers of drifting snow. `/snow-theme light` turns it into a snowy morning. The app's colors switch to match.
- **In the terminal (fullscreen layout):** snow falls through the blank cells of the window.
- **Everywhere:** a small row above the prompt with `Slower`, `Faster`, `Lights off` and `Hide` buttons.

## Controls

| Command | What it does |
| --- | --- |
| `/snow` | Shows the current snow and lights settings |
| `/snow-faster`, `/snow-slower` | One step faster or slower |
| `/lights`, `/lights on`, `/lights off` | Switches the lights |
| `/snow-theme light`, `/snow-theme dark` | Switches between a snowy morning and a winter night |
| `/snow off`, `gentle`, `steady`, `brisk`, `blizzard` | Picks a level by name |
| `/snow hide`, `/snow show` | Hides or shows the row of buttons |

Your choices are remembered for the next session.

## Notes

- The plugin sets a theme, so it takes the place of another plugin's theme while it is installed.
- If your system asks for reduced motion, the scene is drawn still and the terminal snow is not shown.

## Development

```bash
claude plugin validate .
```

```bash
claude plugin test .
```

## License

MIT

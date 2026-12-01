# Theme

The app has a single theme that matches the landing page, with a light and a dark mode. There is no palette switcher. Light is the default; the public pages (`.vsta-scope`) are always light.

## Files

| File | Content |
| --- | --- |
| `src/styles/vsta.css` | VSTA design tokens (`--color-vsta-*`) shared with the landing page |
| `src/styles/theme.css` | shadcn tokens (`--primary`, `--sidebar`, …) built from the VSTA tokens, and the Tailwind mappings |
| `src/components/themes/font.config.ts` | Fonts: Be Vietnam Pro (text) and Geist Mono (code) |

## Changing colors

- Change a brand color in `vsta.css`; it updates the landing page and the dashboard.
- Change which brand color a UI role uses in `theme.css`: `:root` for light, `.dark` for dark.
- The info panel (`infobar`) overrides the sidebar tokens so it stays light.

## Light and dark mode

`next-themes` sets the `.dark` class. The toggle is `src/components/themes/theme-mode-toggle.tsx`, and Cmd+K has the same actions.

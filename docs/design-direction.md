# Design direction

## Personality

AbilityHire is warm, confident, human and hopeful. It speaks plainly, treats people as professionals, and never asks for pity. It shows people doing things, not being helped.

## Directions considered

1. **Madaba mosaic.** Small tiles of many colors that form one picture, from the mosaics of Jordan. Rich and local, but the detail becomes noise at 400% zoom and with low vision.
2. **Hands.** Large gestures from sign language as the main image. Expressive, but it speaks for one community and says little to the others.
3. **Tactile path (chosen).** The raised paving that guides blind people through a city. Bars mean "keep going", dots mean "stop and decide".

The tactile path was chosen because it belongs to the subject, it is already a language with a meaning, it stays clear at any size and in one color, and it can do work in the interface instead of decorating it.

## How the path is used

| Shape | Meaning | Where |
|---|---|---|
| Bars | Continue | The hero, the connection between steps, progress |
| Dots | Stop and decide | Steps, decision points |
| Slab (0.5rem corners) | Something to stand on | Cards, fields, icons |
| Bar (full round) | Something to press | Buttons, the selected tab |

The path is the one bold element. Everything around it is flat, quiet and aligned to the start of the line. There are no shadows or gradients used as decoration.

## Identity

- **Mark:** two leaning bars and one dot form the letter A and a person standing on the path. It works in one color. Source: `frontend/public/favicon.svg` and `frontend/src/brand/Logo.tsx`.
- **Purple** is the color used around the world for the rights of people with disabilities. **Yellow** is the color of tactile paving. They are far apart in lightness, so they stay distinct with every type of color vision.
- **Type:** Readex Pro for Arabic and Latin, self-hosted as one variable font per script. It was drawn to make reading easier, and both scripts belong to the same family.
- **Illustration:** people made of bars and dots, with visible and hidden disabilities: a white cane, a wheelchair, sign language, a sunflower lanyard. Illustration colors stay the same in every theme.
- **Icons:** Lucide, 24 px grid, 2 px stroke. Icons never carry meaning alone.

## Voice

Short sentences, sentence case, plain verbs. A button says what it does, and the message after it uses the same word. Errors say what is wrong and how to fix it.

## Layout

Every screen is designed at 360 px first. Phones and tablets get a bottom tab bar, wide screens get the same five places in the header. Touch targets are at least 48 × 48 px. Safe areas are respected on every fixed element. Nothing needs hover or a swipe.

## Motion

150 to 400 ms, ease out. Movement only answers an action or shows where something came from. Nothing flashes, nothing plays by itself. Reduced motion turns it off.

## Focus

A dark ring with a yellow ring inside it, so it is visible on every background. Dark themes swap the two.

## Themes

Light, dark, light high contrast and dark high contrast. All values are CSS variables in `frontend/src/styles/tokens.css`. There are five status tones, always with an icon and text.

Text, borders and focus rings need 4.5:1 in light and dark and 7:1 in high contrast. `npm run test` fails when a pair is below its minimum. Measured ratios (print them again with `node scripts/contrast.mjs`):

| Pair | light | dark | light high contrast | dark high contrast |
|---|---|---|---|---|
| `text` on `page` | 17.4 | 16.8 | 21.0 | 21.0 |
| `text-muted` on `page` | 8.1 | 11.1 | 21.0 | 21.0 |
| `link` on `page` | 10.5 | 11.0 | 14.8 | 16.9 |
| `border` on `page` | 5.4 | 7.0 | 21.0 | 21.0 |
| `brand` on `page` | 12.5 | 11.7 | 17.2 | 14.7 |
| `success` on `page` | 7.7 | 11.1 | 12.0 | 16.8 |
| `info` on `page` | 8.3 | 10.9 | 13.1 | 13.5 |
| `warning` on `page` | 8.3 | 12.8 | 12.7 | 16.3 |
| `danger` on `page` | 8.3 | 10.3 | 11.9 | 12.9 |
| `neutral` on `page` | 9.0 | 11.1 | 21.0 | 21.0 |
| `text` on `surface` | 15.6 | 15.0 | 21.0 | 21.0 |
| `text-muted` on `surface` | 7.2 | 10.0 | 21.0 | 21.0 |
| `link` on `surface` | 9.4 | 9.8 | 14.8 | 16.9 |
| `border` on `surface` | 4.9 | 6.2 | 21.0 | 21.0 |
| `brand` on `surface` | 11.2 | 10.4 | 17.2 | 14.7 |
| `success` on `surface` | 6.9 | 10.0 | 12.0 | 16.8 |
| `info` on `surface` | 7.4 | 9.7 | 13.1 | 13.5 |
| `warning` on `surface` | 7.4 | 11.5 | 12.7 | 16.3 |
| `danger` on `surface` | 7.4 | 9.3 | 11.9 | 12.9 |
| `neutral` on `surface` | 8.0 | 10.0 | 21.0 | 21.0 |
| `text` on `surface-raised` | 17.4 | 13.3 | 21.0 | 21.0 |
| `text-muted` on `surface-raised` | 8.1 | 8.9 | 21.0 | 21.0 |
| `link` on `surface-raised` | 10.5 | 8.7 | 14.8 | 16.9 |
| `border` on `surface-raised` | 5.4 | 5.5 | 21.0 | 21.0 |
| `brand` on `surface-raised` | 12.5 | 9.3 | 17.2 | 14.7 |
| `success` on `surface-raised` | 7.7 | 8.9 | 12.0 | 16.8 |
| `info` on `surface-raised` | 8.3 | 8.6 | 13.1 | 13.5 |
| `warning` on `surface-raised` | 8.3 | 10.2 | 12.7 | 16.3 |
| `danger` on `surface-raised` | 8.3 | 8.2 | 11.9 | 12.9 |
| `neutral` on `surface-raised` | 9.0 | 8.9 | 21.0 | 21.0 |
| `success` on `success-surface` | 6.7 | 8.2 | 12.0 | 16.8 |
| `info` on `info-surface` | 7.1 | 8.1 | 13.1 | 13.5 |
| `warning` on `warning-surface` | 7.4 | 9.4 | 12.7 | 16.3 |
| `danger` on `danger-surface` | 7.1 | 8.4 | 11.9 | 12.9 |
| `neutral` on `neutral-surface` | 7.5 | 7.9 | 21.0 | 21.0 |
| `text` on `success-surface` | 15.2 | 12.3 | 21.0 | 21.0 |
| `text` on `info-surface` | 14.9 | 12.5 | 21.0 | 21.0 |
| `text` on `warning-surface` | 15.5 | 12.3 | 21.0 | 21.0 |
| `text` on `danger-surface` | 14.8 | 13.5 | 21.0 | 21.0 |
| `text` on `neutral-surface` | 14.5 | 11.8 | 21.0 | 21.0 |
| `on-brand` on `brand` | 12.5 | 11.0 | 17.2 | 14.7 |
| `on-brand` on `brand-hover` | 15.6 | 12.6 | 21.0 | 21.0 |
| `on-brand-panel` on `brand-panel` | 15.6 | 12.5 | 17.2 | 21.0 |
| `guide` on `brand-panel` | 9.9 | 8.7 | 10.9 | 14.7 |
| `on-guide` on `guide` | 11.0 | 11.0 | 13.4 | 14.7 |
| `on-danger` on `danger` | 8.3 | 9.8 | 11.9 | 12.9 |
| `focus-outer` on `page` | 17.4 | 11.7 | 21.0 | 14.7 |
| `focus-outer` on `surface` | 15.6 | 10.4 | 21.0 | 14.7 |
| `focus-outer` on `focus-inner` | 11.0 | 11.7 | 13.4 | 14.7 |

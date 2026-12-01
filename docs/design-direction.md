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

The path is the one bold element. Everything around it is flat, quiet and aligned to the start of the line. There are no shadows or gradients used as decoration. Large areas are never colorful.

## Identity

- **Mark:** two leaning bars and one dot form the letter A and a person standing on the path. It works in one color. Source: `frontend/public/favicon.svg` and `frontend/src/brand/Logo.tsx`.
- **Purple** is the color used around the world for the rights of people with disabilities. It is an accent: logo, headings, primary buttons, links and focus. **Gold** is the softened yellow of tactile paving, used for the path and a few highlights. They are far apart in lightness, so they stay distinct with every type of color vision.
- **Type:** Readex Pro for Arabic and Latin, self-hosted as one variable font per script. It was drawn to make reading easier, and both scripts belong to the same family.
- **Illustration:** people made of bars and dots, with visible and hidden disabilities: a white cane, a wheelchair, sign language, a sunflower lanyard. Every theme has its own illustration colors; the calm theme is almost without color.
- **Icons:** Lucide, 24 px grid, 2 px stroke. Icons never carry meaning alone.

## Voice

Short sentences, sentence case, plain verbs. A button says what it does, and the message after it uses the same word. Errors say what is wrong and how to fix it.

## Layout

Every screen is designed at 360 px first. Phones and tablets get a bottom tab bar, wide screens get the same five places in the header. Touch targets are at least 48 × 48 px. Safe areas are respected on every fixed element. Nothing needs hover or a swipe.

## Motion

150 to 400 ms, ease out. Movement only answers an action or shows where something came from. Nothing flashes, nothing plays by itself. Reduced motion turns it off.

## Focus

A dark purple ring with a light ring inside it, so it is visible on every background. Dark themes swap the two. The high-contrast themes use black and yellow.

## Themes

| Theme | For | Background |
|---|---|---|
| Light (default) | Most people | Warm off-white, white cards, very light lavender bands |
| Dark | Light sensitivity, evenings | Charcoal, off-white text |
| Calm | Migraine, autism, sensory overload, dyslexia | Almost grey, muted colors, no movement, more space between lines |
| Light high contrast | Low vision | White and black, strong purple and yellow |
| Dark high contrast | Low vision | Black and white, yellow |

High contrast is a separate switch. With the calm theme it gives the light high-contrast colors and keeps the calm spacing and stillness. All values are CSS variables in `frontend/src/styles/tokens.css`. There are five status tones, always with an icon and text.

### Why the first palette was replaced

The first version had a full-width deep purple hero and footer with bright yellow on top. Large saturated areas and harsh color pairs tire the eyes and can trigger discomfort for people with migraine, light sensitivity, autism, dyslexia or Irlen syndrome. Contrast belongs to text and controls, not to whole backgrounds. So purple became an accent, yellow became a softer gold, fills and illustrations lost about a fifth of their color strength on average (measured as chroma in the light theme), and the calm theme was added. The high-contrast themes kept their colors, because their users choose them for their strength.

Screenshots of the home page and the style guide in every theme, at 1440 and 360 px, are kept outside the repository in `tmp/screenshots/palette-before/` and `tmp/screenshots/palette-after/`.

### Limits

- Text, control borders and focus rings need 4.5:1 in light, dark and calm, and 7:1 in high contrast. `border-subtle` only separates cards from the page and carries no information.
- Large backgrounds (`page`, `surface`, `surface-raised`, `band`) have a limit on their color strength, measured as OKLCH chroma: 0.02 in light and dark, 0.01 in calm. Chroma is used instead of HSL saturation because HSL calls an almost white color fully saturated. The old hero background measures more than four times the limit. The high-contrast themes have no limit.
- The dark and calm themes use no pure black or white for backgrounds and text.

`npm run test` fails when a value crosses a limit. Print every table again with `node scripts/contrast.mjs`.

### Categories and color vision

Map categories and status tones start from the hues of the Okabe-Ito palette (blue, sky blue, bluish green, vermillion, reddish purple, orange, grey) and are muted to fit each theme. Their lightness was chosen so that every pair stays apart with every type of color vision.

- **Threshold:** every pair in a group differs by at least 12 (CIEDE2000) with full color vision, protanopia, deuteranopia and tritanopia. The simulation uses the Machado 2009 matrices at full strength, in linear light. Markers also reach 3:1 against every background and against their icon.
- **Never color alone:** every category has its own icon, its own shape and a text label. Hospital square, clinic circle, rehabilitation hexagon, restaurant diamond, hotel pentagon, shop octagon, street feature triangle. Status pills always have an icon and text.
- **Markers** have a light and a dark outline, so one of them shows on any map. Selection changes the size and the outline, not the color.
- In grayscale some colors share a lightness. Shape, icon and label tell them apart.
- The style guide shows all of it as seen with each type of color vision.

| Color | light | dark | calm | light high contrast | dark high contrast |
|---|---|---|---|---|---|
| `category-hospitals` | #122a6b | #69aee8 | #3e5d7e | #031c77 | #689bf1 |
| `category-clinics` | #2982b9 | #a3ebff | #00374c | #0076ae | #43deff |
| `category-rehabilitation` | #1f7047 | #269076 | #5e8669 | #00663c | #90c49d |
| `category-restaurants` | #732410 | #d7925c | #7a513b | #901c0a | #e27f4c |
| `category-hotels` | #8e4477 | #ab6ba3 | #9e748d | #a93a7a | #c793b7 |
| `category-shops` | #8f7300 | #f2d985 | #4c2e0c | #907300 | #f8c75c |
| `category-street` | #4a4a4a | #a1a1a2 | #585859 | #45444c | #d5d5d6 |
| `success` | #13724c | #9bf3ce | #466b59 | #005940 | #86fac7 |
| `info` | #00467b | #8cb4f2 | #283a58 | #002c79 | #6bb3fd |
| `warning` | #864f00 | #e5c781 | #65452a | #7c4500 | #f4cc68 |
| `danger` | #671c22 | #e0908c | #3f1a14 | #5f0004 | #fb918a |
| `neutral` | #48454b | #b6b5ba | #404042 | #302f37 | #c0bec4 |

Smallest difference between any two colors of a group:

| Theme | full color vision | protanopia | deuteranopia | tritanopia |
|---|---|---|---|---|
| light | 19.5 | 12.9 | 12.7 | 12.7 |
| dark | 18.5 | 12.6 | 12.9 | 13.5 |
| calm | 13.2 | 12.6 | 12.8 | 12.7 |
| light high contrast | 20.6 | 12.8 | 12.8 | 12.8 |
| dark high contrast | 22.3 | 12.8 | 12.7 | 12.7 |
| calm high contrast | 20.6 | 12.8 | 12.8 | 12.8 |

### Contrast

| Pair | light | dark | calm | light high contrast | dark high contrast | calm high contrast |
|---|---|---|---|---|---|---|
| `text` on `page` | 13.9 | 13.8 | 11.3 | 21.0 | 21.0 | 21.0 |
| `text-muted` on `page` | 6.8 | 9.3 | 6.5 | 21.0 | 21.0 | 21.0 |
| `link` on `page` | 7.5 | 9.4 | 7.0 | 14.8 | 16.9 | 14.8 |
| `border` on `page` | 4.9 | 6.0 | 5.1 | 21.0 | 21.0 | 21.0 |
| `brand` on `page` | 6.8 | 8.8 | 6.2 | 17.2 | 14.7 | 17.2 |
| `heading` on `page` | 9.4 | 11.7 | 11.3 | 21.0 | 21.0 | 21.0 |
| `success` on `page` | 5.6 | 12.9 | 5.4 | 8.4 | 16.5 | 8.4 |
| `info` on `page` | 9.2 | 8.0 | 10.4 | 12.8 | 9.5 | 12.8 |
| `warning` on `page` | 6.3 | 10.3 | 7.8 | 7.8 | 13.7 | 7.8 |
| `danger` on `page` | 11.2 | 6.8 | 14.0 | 14.1 | 9.5 | 14.1 |
| `neutral` on `page` | 8.9 | 8.3 | 9.4 | 13.2 | 11.4 | 13.2 |
| `text` on `surface` | 13.1 | 12.5 | 10.6 | 21.0 | 21.0 | 21.0 |
| `text-muted` on `surface` | 6.4 | 8.4 | 6.1 | 21.0 | 21.0 | 21.0 |
| `link` on `surface` | 7.1 | 8.5 | 6.6 | 14.8 | 16.9 | 14.8 |
| `border` on `surface` | 4.6 | 5.4 | 4.8 | 21.0 | 21.0 | 21.0 |
| `brand` on `surface` | 6.4 | 8.0 | 5.8 | 17.2 | 14.7 | 17.2 |
| `heading` on `surface` | 8.9 | 10.6 | 10.6 | 21.0 | 21.0 | 21.0 |
| `success` on `surface` | 5.3 | 11.7 | 5.1 | 8.4 | 16.5 | 8.4 |
| `info` on `surface` | 8.6 | 7.2 | 9.8 | 12.8 | 9.5 | 12.8 |
| `warning` on `surface` | 6.0 | 9.3 | 7.4 | 7.8 | 13.7 | 7.8 |
| `danger` on `surface` | 10.6 | 6.2 | 13.1 | 14.1 | 9.5 | 14.1 |
| `neutral` on `surface` | 8.4 | 7.5 | 8.8 | 13.2 | 11.4 | 13.2 |
| `text` on `surface-raised` | 14.8 | 11.3 | 11.8 | 21.0 | 21.0 | 21.0 |
| `text-muted` on `surface-raised` | 7.2 | 7.6 | 6.8 | 21.0 | 21.0 | 21.0 |
| `link` on `surface-raised` | 8.0 | 7.7 | 7.3 | 14.8 | 16.9 | 14.8 |
| `border` on `surface-raised` | 5.1 | 4.9 | 5.3 | 21.0 | 21.0 | 21.0 |
| `brand` on `surface-raised` | 7.2 | 7.2 | 6.5 | 17.2 | 14.7 | 17.2 |
| `heading` on `surface-raised` | 10.0 | 9.6 | 11.8 | 21.0 | 21.0 | 21.0 |
| `success` on `surface-raised` | 5.9 | 10.6 | 5.7 | 8.4 | 16.5 | 8.4 |
| `info` on `surface-raised` | 9.7 | 6.5 | 10.9 | 12.8 | 9.5 | 12.8 |
| `warning` on `surface-raised` | 6.7 | 8.4 | 8.2 | 7.8 | 13.7 | 7.8 |
| `danger` on `surface-raised` | 11.9 | 5.6 | 14.6 | 14.1 | 9.5 | 14.1 |
| `neutral` on `surface-raised` | 9.4 | 6.8 | 9.8 | 13.2 | 11.4 | 13.2 |
| `success` on `success-surface` | 5.1 | 9.9 | 5.2 | 8.4 | 16.5 | 8.4 |
| `info` on `info-surface` | 8.4 | 6.2 | 9.8 | 12.8 | 9.5 | 12.8 |
| `warning` on `warning-surface` | 5.9 | 7.9 | 7.4 | 7.8 | 13.7 | 7.8 |
| `danger` on `danger-surface` | 10.1 | 5.4 | 12.9 | 14.1 | 9.5 | 14.1 |
| `neutral` on `neutral-surface` | 7.9 | 5.8 | 8.4 | 13.2 | 11.4 | 13.2 |
| `text` on `success-surface` | 12.8 | 10.6 | 10.7 | 21.0 | 21.0 | 21.0 |
| `text` on `info-surface` | 12.7 | 10.7 | 10.6 | 21.0 | 21.0 | 21.0 |
| `text` on `warning-surface` | 13.0 | 10.7 | 10.6 | 21.0 | 21.0 | 21.0 |
| `text` on `danger-surface` | 12.5 | 10.9 | 10.5 | 21.0 | 21.0 | 21.0 |
| `text` on `neutral-surface` | 12.4 | 9.7 | 10.1 | 21.0 | 21.0 | 21.0 |
| `on-brand` on `brand` | 7.2 | 8.6 | 6.5 | 17.2 | 14.7 | 17.2 |
| `on-brand` on `brand-hover` | 9.3 | 10.3 | 8.4 | 21.0 | 21.0 | 21.0 |
| `on-band` on `band` | 13.1 | 12.5 | 10.6 | 17.2 | 21.0 | 17.2 |
| `heading-on-band` on `band` | 8.9 | 10.6 | 10.6 | 17.2 | 21.0 | 17.2 |
| `band-action` on `band` | 6.4 | 8.0 | 5.8 | 10.9 | 14.7 | 10.9 |
| `on-band-action` on `band-action` | 7.2 | 8.6 | 6.5 | 13.4 | 14.7 | 13.4 |
| `on-logo` on `logo` | 7.2 | 7.1 | 6.5 | 17.2 | 21.0 | 17.2 |
| `on-guide` on `guide` | 7.1 | 7.2 | 7.0 | 13.4 | 14.7 | 13.4 |
| `on-danger` on `danger` | 11.9 | 6.7 | 14.6 | 14.1 | 9.5 | 14.1 |
| `focus-outer` on `page` | 8.7 | 10.6 | 8.0 | 21.0 | 14.7 | 21.0 |
| `focus-outer` on `surface` | 8.2 | 9.6 | 7.6 | 21.0 | 14.7 | 21.0 |
| `focus-outer` on `focus-inner` | 9.3 | 10.6 | 8.4 | 13.4 | 14.7 | 13.4 |

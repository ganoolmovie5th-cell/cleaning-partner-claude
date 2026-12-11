---
name: Gantian
colors:
  primary: "#1F5F55"
  on-primary: "#FFFFFF"
  primary-container: "#D6EBE5"
  on-primary-container: "#0E3A33"
  secondary: "#B4491F"
  on-secondary: "#FFFFFF"
  secondary-container: "#F8DFD2"
  on-secondary-container: "#6B2A10"
  background: "#FAF6EF"
  surface: "#FFFFFF"
  surface-muted: "#F1EBDF"
  on-surface: "#1E2422"
  on-surface-muted: "#5A625E"
  outline: "#D9D1C2"
  error: "#B3261E"
  on-error: "#FFFFFF"
typography:
  display:
    fontFamily: Nunito
    fontSize: 40px
    fontWeight: "800"
    lineHeight: 46px
    letterSpacing: -0.02em
  headline:
    fontFamily: Nunito
    fontSize: 24px
    fontWeight: "800"
    lineHeight: 30px
  title:
    fontFamily: Nunito
    fontSize: 18px
    fontWeight: "700"
    lineHeight: 24px
  body:
    fontFamily: Nunito
    fontSize: 16px
    fontWeight: "500"
    lineHeight: 24px
  caption:
    fontFamily: Nunito
    fontSize: 13px
    fontWeight: "600"
    lineHeight: 18px
    letterSpacing: 0.02em
rounded:
  sm: 8px
  md: 14px
  lg: 22px
  full: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
motion:
  fast: 150ms
  base: 240ms
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.title}"
    rounded: "{rounded.full}"
    padding: 14px
    height: 48px
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.title}"
    rounded: "{rounded.full}"
    padding: 14px
    height: 48px
  button-danger:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-error}"
    typography: "{typography.title}"
    rounded: "{rounded.full}"
    padding: 14px
    height: 48px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: 16px
  chip-turn:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 8px
  chip-wait:
    backgroundColor: "{colors.secondary-container}"
    textColor: "{colors.on-secondary-container}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 8px
---

## Overview

Gantian is a shared chore rota for two people. The tone is calm and fair, like a tidy kitchen on a Sunday morning. It should defuse arguments, not start new ones. Warm paper background, deep green for "your turn", terracotta for "waiting on someone". No gradients, no glow, no decoration without a job.

## Colors

- `primary` (deep green): the main action and the "giliran kamu" state.
- `secondary` (terracotta): states that wait on the partner, and the confirm action.
- `background` and `surface`: warm paper behind white cards. `surface-muted` separates inactive blocks.
- `error`: destructive actions and rejections only.
- All text and background pairs meet WCAG AA.

## Typography

Nunito throughout. Rounded terminals feel friendly without being childish. Weight 800 for headings, 500 for body. Never go below 13px.

## Layout

Single column, max width 640px, centered. Bottom tab bar on mobile with four tabs: Tugas, Konfirmasi, Riwayat, Adil. Same tabs sit in a top row on desktop. Touch targets are at least 44px.

## Elevation & Depth

Flat. Cards use a 1px `outline` border instead of shadows.

## Shapes

Cards use `rounded.lg`, inputs `rounded.md`, buttons and chips `rounded.full`.

## Motion

`fast` for hover and press, `base` for the slide-to-confirm thumb and tab changes. Respect `prefers-reduced-motion` by removing all transitions.

## Voice & Content Strategy

Indonesian, informal, short. Say "giliran kamu", never "assigned". No blame wording. Empty states say what to do next.

## Components

- Slide-to-confirm: a track with a draggable thumb. Reaching the end triggers the action. Also operable with keyboard (Enter or Space on the thumb) so it stays accessible.
- Chore card: name, a turn chip, and one action area.
- Fairness bar: two stacked segments per chore, one per person, labeled with counts.

## Do's and Don'ts

- Do show who is next on every chore card.
- Do keep one primary action per card.
- Don't use red for anything except destructive actions.
- Don't use emoji as icons. Use inline SVG.
- Don't hardcode colors or sizes outside `:root`.

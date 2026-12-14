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
  avatar-skin: "#F3C9A5"
  avatar-hair: "#3B2A24"
  on-error: "#FFFFFF"
  warn-container: "#FCEBC7"
  on-warn-container: "#5C3A00"
  scrim: "#0B0F0E"
  avatar-ink: "#1E2422"
  dark-background: "#121715"
  dark-surface: "#1A211E"
  dark-surface-muted: "#242C29"
  dark-on-surface: "#E6EBE8"
  dark-on-surface-muted: "#A4AEA9"
  dark-outline: "#36423D"
  dark-primary: "#7FCBB8"
  dark-on-primary: "#0B2A24"
  dark-primary-container: "#1E3B35"
  dark-on-primary-container: "#CBEBE2"
  dark-secondary: "#F2A47F"
  dark-on-secondary: "#3A1606"
  dark-secondary-container: "#4A2A1C"
  dark-on-secondary-container: "#F8DFD2"
  dark-error: "#F2B8B5"
  dark-on-error: "#601410"
  dark-warn-container: "#4A3510"
  dark-on-warn-container: "#FCE3A6"
typography:
  hero:
    fontFamily: Nunito
    fontSize: 52px
    fontWeight: "800"
    lineHeight: 58px
    letterSpacing: -0.025em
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
  xxl: 72px
motion:
  fast: 150ms
  base: 240ms
  confirm: 700ms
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
  chip-stale:
    backgroundColor: "{colors.warn-container}"
    textColor: "{colors.on-warn-container}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 8px
  chip-stale-dark:
    backgroundColor: "{colors.dark-warn-container}"
    textColor: "{colors.dark-on-warn-container}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: 8px
  button-primary-dark:
    backgroundColor: "{colors.dark-primary}"
    textColor: "{colors.dark-on-primary}"
    typography: "{typography.title}"
    rounded: "{rounded.full}"
    padding: 14px
    height: 48px
  card-dark:
    backgroundColor: "{colors.dark-surface}"
    textColor: "{colors.dark-on-surface}"
    rounded: "{rounded.lg}"
    padding: 16px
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
- `warn-container` / `on-warn-container` (amber): only for stale reminders, a task stuck 3 days or more. Amber is a nudge, not an error.
- `scrim`: dialog backdrop in both modes.
- Dark mode: every role has a `dark-` twin with the same name. Light is the default. The user can switch in the header (landing, auth) or in Rumah. Dark swaps the deep green for a soft mint and the terracotta for a peach so both stay readable on near-black. Photos and the logo stay unchanged.
- All text and background pairs meet WCAG AA in both modes.

## Typography

Nunito throughout. Rounded terminals feel friendly without being childish. Weight 800 for headings, 500 for body. `hero` is only for the landing headline on wide screens and drops to `display` on phones. Never go below 13px.

## Layout

Three widths. App screens: single column, max 640px. Auth screens (masuk, daftar, lupa, reset): one 420px column centered both ways in the viewport, logo on top, then a single card holding title, subtitle and form; the mode switch sits under the card as a small text link, never a second big button. Landing: 1040px grid shared by header, hero, steps and footer so every edge lines up. Hero is two columns from 900px (copy left, phone right, vertically centered, phone capped so the whole hero fits one screen). Steps are four equal cards from 900px, two from 600px, one below. Section gaps use `spacing.xxl`. Footer has a top border and aligns with the grid. Four tabs, each with an icon: Tugas (the rota), Konfirmasi (everything waiting on you), Riwayat (fairness count plus history), Rumah (house name, members, invite code, logout). The tab bar sits under the header and sticks to the top on every screen size, so the menu always comes before the content. The logo mark replaces the wordmark at top left and links home. Touch targets are at least 44px. Only the house owner sees add, edit and delete controls.

## Elevation & Depth

Flat. Cards use a 1px `outline` border instead of shadows.

## Shapes

Cards use `rounded.lg`, inputs `rounded.md`, buttons and chips `rounded.full`.

## Motion

`fast` for hover and press, `base` for the slide-to-confirm thumb and tab changes. Respect `prefers-reduced-motion` by removing all transitions.

## Voice & Content Strategy

Indonesian by default, English as an option (same tone: casual, short, second person). Every UI string, including database error messages, has both versions. Say "giliran kamu", never "assigned". No blame wording. Empty states say what to do next.

## Components

- Slide-to-confirm: a track with a draggable thumb, in the style of ride-hailing driver apps. While dragging, a fill grows behind the thumb, the label fades out and a halo widens around the thumb. Releasing past 88% snaps the thumb to the end, swaps the arrow for a check, bursts a ring, shows a short done label (`motion.confirm`) and vibrates where supported. Releasing earlier springs back. At rest the label shimmers and three chevrons pulse. Enter or Space on the thumb completes it, so it stays keyboard accessible.
- Password field: show/hide toggle at the right edge, live checklist of rules (12+ characters, lowercase, uppercase, number, special character) and a repeat field.
- Avatar: round character, cowok on the green container and cewek on the terracotta container. One of each per house. Shown beside names in turn chips, the member list and the fairness legend.
- Header: logo mark, a small "Rumah" label over the house name on the left, and a profile pill on the right (greeting, name, avatar) that opens the Rumah tab.
- Confirm dialog: native `<dialog>` with dimmed backdrop, Batal (focused first) and a red destructive action. Used for deleting a chore and the one-time username change. Never use the browser `confirm()`.
- Proof photo: optional ghost button with a camera icon above the slider. Shows a 56px thumbnail once picked. In Konfirmasi and Riwayat it shows as a 4:3 tile that opens full size in a dialog.
- Weekly summary: card at the top of Riwayat. One tile per person (avatar, count, change against last week) and a short list of facts. Skipped turns never count as work.
- Demo video: 28-second screen recording of the real app with demo data, in a phone frame (10px on-surface border, 40px radius). Muted, looping, autoplay. With reduced motion it stays paused with controls. Landing goes two columns from 900px: copy left, phone right.
- Logo: a broom on the primary tile, bristles in terracotta.
- Stale reminder: a task in the same state for 3+ days gets an amber chip ("Belum dikerjakan 4 hari"), moves to the top of its group, and a banner above the list counts them.
- Notes: a short thread inside the opened chore card. Both people can write, only the author can delete. The closed card shows a note count. Rejecting a done task asks for an optional reason that is saved as a note.
- Prefs toggle: a pill with the language code (ID/EN) and a sun/moon icon button.
- Add-task disclosure: a round plus icon that turns into a minus when open.
- Chore card: collapsed by default (`<details>`), showing only the name, the status chip and a chevron, so long lists stay short. Tap to open the actions (photo, slider, skip, edit, delete). The add button sits at the top next to the summary line and opens a dialog. Changing whose turn it is becomes a proposal the partner approves in Konfirmasi.
- Fairness bar: two stacked segments per chore, one per person, labeled with counts.

## Do's and Don'ts

- Do show who is next on every chore card.
- Do keep one primary action per card.
- Don't use red for anything except destructive actions.
- Don't use emoji as icons. Use inline SVG.
- Don't hardcode colors or sizes outside `:root`.

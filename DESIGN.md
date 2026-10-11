---
version: alpha
name: OpenFront Industrial
description: Russian territorial strategy with a measured industrial economy.
colors:
  primary: "#0084d1"
  secondary: "#3fa9f5"
  background: "#0a1628"
  surface: "#111827cc"
  text: "#ffffff"
  gold: "#ffd700"
typography:
  sans:
    fontFamily: "OpenFront, Inter, Arial, sans-serif"
  mono:
    fontFamily: "ui-monospace, monospace"
rounded:
  DEFAULT: "0.5rem"
  sm: "0.25rem"
  lg: "0.75rem"
spacing:
  income-gap: "0.25rem"
  income-padding: "0.5rem"
components:
  economy-panel: {}
  build-menu: {}
  difficulty-card: {}
---

# OpenFront Industrial Design System

## Overview

The existing OpenFront map is the visual reference and the primary surface.
Retain the familiar controls, symbols, compact overlays and dark translucent
panels. The economy is explained beside the gold count and on factory cards.
Do not introduce a separate dashboard that obscures the battlefield.

Audience: the user and friends playing long tactical matches. Russian is the
default for new profiles; existing language choices are preserved. Numbers
must be readable in the middle of a match. The target market is not inferred
from locale. Dense strategy UI, desktop and mobile browsers, dark theme.

## Colors

The canonical sources are src/client/styles.css @theme and
src/client/styles/core/variables.css. This document mirrors those sources,
and does not generate a second token system. Malibu blue is selection and
focus, translucent navy is background, white text has subdued secondary copy,
and gold denotes currency. New economy rows use existing utilities.

## Typography

Use the existing font stack and Cyrillic-capable Arial fallback. Keep figures
tabular in income rows. Use simple Russian sentence case for explanatory copy.

## Layout

Income disclosure sits below both desktop and mobile controls, once per HUD.
Two columns pair label and value; the disclosure is collapsed initially.
Building cards retain upstream scrolling and placement. Avoid fixed widths
for new translated copy. Labels wrap; values align right.

## Elevation & Depth

Reuse existing panel contrast and modal layers. No extra shadows or decorative
gradients are introduced by the industrial UI.

## Shapes

Reuse upstream rounded panels, cards and buttons. The income disclosure uses
the existing small radius, 8px padding and 4px row spacing.

## Components

Difficulty cards have exactly three available choices; the information bubble
describes behavior and equal resources. Existing focus and disabled states
remain. A native details/summary element owns income disclosure and keyboard
interaction. Factory cards show marginal autonomous income and current
construction payback; route income is conditional and not guaranteed.

## Motion

Reuse upstream feedback, with no new decorative animation. Gold gain and map
movement remain existing behavior. The added disclosure needs no animation.

## Verification

Type checking, deterministic engine tests, production build, and browser
checks cover changed surfaces. premium-ui.json scopes the static audit to
existing HUD code; inherited findings must be recorded separately from new
economy behavior. UX-CONTRACT.md records canonical interaction owners.

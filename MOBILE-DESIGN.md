# MOBILE-DESIGN.md — Food Corner

Source of truth for design decisions (Mobile Taste). Read before changing any UI.

```
APP READ: recipe-keeping utility for a home cook who collects links from YouTube / Facebook / Instagram,
calm editorial kitchen language, leaning branded-native (Expo Router, native tab bar, custom content).
platforms: iOS first-class · Android first-class · web (installable, GitHub Pages)
posture: unified-brand
NAV READ: bottom tabs (Recipes · Shopping · More); recipe detail and editor are pushed/modal stacks.
```

## Dials
DESIGN_EXPRESSION 5 · MOTION_INTENSITY 3 · VISUAL_DENSITY 4
Chrome stays native (tabs, headers, transitions). Brand lives in content: type, colour, cards.

## Anti-default commitments
No indigo/violet gradients, no centre FAB, no emoji-as-icons, no onboarding carousel, no cream background.
Empty state is one sentence and one button.

## Signature element
Recipe title set in a serif display face on the detail screen — everything else is quiet system UI.

## Tokens (src/theme.ts)
Light: bg #F3F6EF (herb paper) · card #FFFFFF · ink #1D2A1F · mute #5B6B5E · accent paprika #B83A18
Dark:  bg #121813 · card #1B241C · ink #EEF3EA · mute #A3B3A6 · accent #F08A66
Spacing 4/8/12/16/24 · radius 8/14/20 · touch targets ≥ 44pt · reduced motion respected.

## HIG checks applied (HIG Doctor)
- Undo instead of "Are you sure?" for deleting a recipe.
- No modal unless it is a form (editor). Sign-in deferred: there is no account.
- Haptics only for physical confirmations (favourite, cooked).
- Dynamic type friendly: no fixed text heights; Dark Mode supported.

## Privacy & security rules
- No analytics, no accounts, no API keys in the app. Data stays on the device (AsyncStorage).
- Transcript service URL must be https (or localhost for development); only video ids are sent to it.
- Imported backups are validated field by field; links open only if http(s).

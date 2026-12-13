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
No indigo gradients, no centre FAB, no emoji-as-icons, no onboarding carousel, no cream/beige. Pastels never carry grey text.
Empty state is one sentence and one button.

## Signature element
Recipe title set in a serif display face on the detail screen — everything else is quiet system UI.

## Tokens (src/theme.ts) — bright pastel system
Pastels are SURFACES (banners, cards, list panels) and always carry dark ink text.
The saturated berry accent is for ACTIONS only (buttons, links, selected chips, star ratings).

Light: bg #FBF7FF lilac-white · card #FFFFFF · ink #2B2140 plum · mute #5E5578 · accent berry #C2255C
Pastels: rose #FFD6E5 · peach #FFE0CC · butter #FFF1B8 · mint #CDF3E1 · sky #CBEAFF · lilac #E3D8FF
Dark:  bg #17121F · card #221B2E · ink #F3EEFF · accent #FF8FB5 · pastels become deep tints of the same hues
Each recipe card takes a stable pastel from its category (`tintFor`); tabs have their own banner colour
(Recipes rose · Shopping sky · More mint). Detail panels: equipment butter · ingredients mint · method lilac · notes peach.
Contrast (WCAG): every text/surface pair is at least 5.3:1 (checked for light and dark); white on berry 5.7:1.
Spacing 4/8/12/16/24 · radius 8/14/20/28 · touch targets ≥ 44pt · reduced motion respected.

## HIG checks applied (HIG Doctor)
- Undo instead of "Are you sure?" for deleting a recipe.
- No modal unless it is a form (editor). Sign-in deferred: there is no account.
- Haptics only for physical confirmations (favourite, cooked).
- Dynamic type friendly: no fixed text heights; Dark Mode supported.

## iPhone notes
She uses an iPhone: the app is installed from Safari (Share → Add to Home Screen). Home-screen apps keep their own storage,
so recipes are added after installing. Icon, status bar and safe-area meta tags live in public/index.html.

## Privacy & security rules
- No analytics, no accounts, no API keys in the app. Data stays on the device (AsyncStorage).
- Transcript service URL must be https (or localhost for development); only video ids are sent to it.
- Imported backups are validated field by field; links open only if http(s).

# Food Corner

A personal recipe keeper. Save recipe links from YouTube, Facebook, Instagram or any website, file them by category, cuisine, cooking style and diet, keep ingredients and equipment next to them, and cook from a tick-off checklist.

No account, no ads, no analytics. Everything is stored on your own device.

Built with Expo (React Native) and Expo Router. One codebase runs on iPhone, Android and the web.

## Features
- Save a link; YouTube thumbnails and titles are fetched automatically
- Organise by category, cuisine / region, cooking style, main ingredient, diet and tags
- Ingredients, equipment, method, notes, rating, favourites, "I cooked this"
- **YouTube transcript to ingredients**: tap *Get transcript & ingredients*, untick anything wrong, add
- **Cook with…**: pick 2 or 3 ingredients you have (potato, paneer, rice…) and see recipes that use all of them first, then ones that use some
- Paste any caption or transcript (Facebook, Instagram, blogs) and extract ingredients from it
- Method can be pulled from the transcript or description too
- **Servings**: say how many people a recipe is for, then change it any time; every quantity (including "(240g)" notes) scales
- **Flexible units**: kg, g, mg, l, ml, cups, bowls, katori, spoons, pinch and more, or type your own
- **Marathi and Hindi ingredient names** (suggested automatically for common ingredients, always editable) with a language switch
- **Multi-select filters** on the front page: category, cuisine, style, main ingredient, diet, difficulty, time
- **Share a recipe as a pretty page** under your own name, choosing what goes in (video link, equipment, method, notes, languages). The recipe travels inside the link itself, so no server ever stores it
- Cooking mode: tick-off lists, screen stays awake
- Shopping list built from recipes, scaled to the number of people
- Installable on Android (Chrome: Install app) and iPhone (Safari: Share, Add to Home Screen), works offline
- Delete has **Undo** instead of "are you sure?"
- Light and dark mode, large touch targets, screen-reader labels
- Backup by copy / paste

## Run it
```bash
npm install
npx expo start          # press w for web, or scan the QR code with Expo Go
```
Checks: `npm run typecheck`. Web build: `npx expo export -p web`.

## Put it online (GitHub Pages)
1. Push this repo to GitHub (branch `main`).
2. Repo → **Settings → Pages → Source: GitHub Actions**.
3. The included workflow builds and publishes to `https://<your-username>.github.io/food-corner/`.
4. On the phone, open that link, then **Add to Home Screen** (Safari) or **Install app** (Chrome).

If you rename the repository, change `experiments.baseUrl` in `app.json` to match.

## Transcript service (optional, free)
Browsers cannot read YouTube captions directly, so a tiny helper does it. It only ever receives the public 11-character video id.

1. Create a free [Cloudflare](https://dash.cloudflare.com/sign-up) account.
2. `cd worker && npx wrangler deploy`
3. Optional but recommended: lock it to your site by adding `ALLOWED_ORIGIN` = `https://<your-username>.github.io` as a variable in the Worker settings.
4. In the app: **More → YouTube transcript service** and paste the address.

### Facebook and Instagram videos (optional)

The same worker can transcribe Facebook, Instagram and captionless YouTube videos through [Supadata](https://supadata.ai) (free plan: 100 requests a month, no card).

1. Create a free Supadata account and copy your API key.
2. `cd worker && npx wrangler secret put SUPADATA_KEY` and paste the key when asked. The key stays in Cloudflare as a secret. Never put it in the code, the app or this repo.
3. Keep `ALLOWED_ORIGIN` set, so only your own site can spend your monthly requests.

In the app, paste a Facebook, Instagram or YouTube link and tap *Get transcript & ingredients*. Only the public video link is sent. Private or group-only videos can't be transcribed; paste the caption instead.

Works for videos that have captions (auto-generated count). YouTube sometimes blocks cloud servers; the app then tells you and you can paste the text instead.

## Privacy and security
- No API keys or secrets are used or stored anywhere in this project.
- Data stays in the device's local storage. Nothing is uploaded; backups are copied by you.
- The only network calls: YouTube thumbnails (`img.youtube.com`) and, if you set it up, your own transcript worker (which, for Facebook and Instagram links, calls Supadata with only the public video link).
- Web build ships a strict Content-Security-Policy; imported backups are validated field by field; links open only if they are `http(s)`.
- Never commit `.env` files or keys. `.gitignore` already excludes them.

## Design notes
Design decisions live in [`MOBILE-DESIGN.md`](MOBILE-DESIGN.md).

## Layout
| Path | What |
|---|---|
| `app/` | screens (Expo Router) |
| `src/lib/extract.ts` | on-device ingredient finder |
| `src/store.tsx` | storage and validation |
| `worker/` | optional Cloudflare transcript helper |
| `.github/workflows/pages.yml` | build and publish the web app |

## Similar open-source projects
Food Corner is deliberately small and phone-first. For a full self-hosted server see [Mealie](https://github.com/mealie-recipes/mealie), [KitchenOwl](https://github.com/TomBursch/kitchenowl) or [Tandoor Recipes](https://github.com/TandoorRecipes/recipes).

MIT licensed.

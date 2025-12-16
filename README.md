# One Park Place North Amenity Auto-Booker

Automates booking an amenity time slot at One Park Place North using Playwright and `ts-node`.

## Prerequisites
- Node.js 18+.
- Install dependencies: `npm install`.
- Install the Playwright browser (once per machine): `npx playwright install chromium` (add `--with-deps` on Linux if needed).

## Configuration
Create a `.env` file in the project root with your credentials and preferences:

```
OPPN_EMAIL=you@example.com
OPPN_PASSWORD=your-password
# Comma-separated labels exactly as shown in the dropdown
OPPN_SLOT_LABELS=7:00pm - 8:00pm,8:00pm - 9:00pm,6:00pm - 7:00pm
```

## Run the script
- Target date is always **local time midnight two days from when you run**.
- Quick check (TypeScript): `node -r ts-node/register -e "require('./book-amenity.ts')"`
- Standard run (TypeScript via ts-node): `npm start`
- JavaScript variant (no ts-node): `node book-amenity.js`
- Debug mode: `npm run debug` (or `npm run debug:break` to break on the first line).

The script opens Chromium (non-headless), books the first matching slot, and saves a screenshot like `booking-2025-December-12.png` in the repo root.

## Schedule for midnight
- `run_at_midnight.sh` waits until the next local midnight, then runs `npm start` and exits.  
  Usage: `./run_at_midnight.sh`
- If you want it to execute the JavaScript file instead, change the last line to `node book-amenity.js`.
- This relies on your machine staying awake and uses the machine’s timezone. Use `cron`/`systemd` if you need a more reliable scheduler.

#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

seconds_until_midnight=$(node - <<'NODE'
const now = new Date();
const midnight = new Date(now);
midnight.setHours(24, 0, 0, 0);
const diffSeconds = Math.max(0, Math.round((midnight.getTime() - now.getTime()) / 1000));
console.log(diffSeconds);
NODE
)

SECONDS_UNTIL_MIDNIGHT=${seconds_until_midnight} node -r dotenv/config - <<'NODE'
const slots =
  (process.env.OPPN_SLOT_LABELS || '')
    .split(',')
    .map(value => value.trim())
    .filter(Boolean);

const secondsUntilMidnight = Number(process.env.SECONDS_UNTIL_MIDNIGHT || 0);
const runStart = new Date(Date.now() + secondsUntilMidnight * 1000); // when the booking actually runs
const date = new Date(runStart);
date.setHours(0, 0, 0, 0);
date.setDate(date.getDate() + 2);

const year = date.getFullYear();
const month = String(date.getMonth() + 1).padStart(2, '0');
const day = String(date.getDate()).padStart(2, '0');

const formatted = `${year}${month}${day}`;
const pretty = date.toLocaleDateString('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
  year: 'numeric',
});

console.log(`Booking target date: ${pretty} (${formatted})`);
console.log(
  slots.length
    ? `Slot attempt order: ${slots.join(', ')}`
    : 'Slot attempt order: none set (OPPN_SLOT_LABELS empty)'
);
NODE

echo "Waiting ${seconds_until_midnight} seconds until midnight..."
npm install
sleep "${seconds_until_midnight}"

echo "Starting booking at $(date)..."
node -r ts-node/register -e "console.log('ts-node works'); require('./book-amenity.ts')" 2>&1

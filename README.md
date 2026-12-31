# Boxed In

A 3D parking game about a grand hotel, a garage that is far too small, and the consequences of your own parking.

**Play:** https://blocked-in.github.io/

You are the night valet at the Grand Palisade. Guests hand you their keys, you put their cars somewhere, and every car stays exactly where you left it. Later they want them back, in an order you can only partly predict.

## What is here

Eighteen nights in three garages, and nine vehicles.

- **Deck One** (1 to 6): one flat floor, twelve bays and one ramp.
- **The Ramps** (7 to 12): two landings and a slope. Anything left without its handbrake goes for a walk.
- **The Carousel** (13 to 18): eleven bays around a turning floor from 1931, and you do the turning.

What happens in them:

- **Arrivals, the lull, departures.** The same garage passes through all three.
- **The door rule.** Doors need room. If yours is blocked, you climb across, crawl out of the back or wriggle through the window.
- **Key tags.** Guests hint at when they will leave. Mark the tag with your guess.
- **Tips.** Speed and condition decide them. Dents stay, and regulars bring theirs back. Neat parking and close shaves pay extra, and a run of clean returns multiplies tips.
- **Passengers.** Wedding cakes slide, dogs honk, hens riot.
- **Odile's bets.** One wager a night from the head valet.
- **The valet booth.** Spend tips on a bicycle, wheel dollies, a whistle and yellow paint for a bay of your own.
- **The Daily Mess.** One jam and one ticket, the same for everyone each day. Fewest moves wins.
- **The film.** Every night ends with the whole evening replayed from above.

## Running it

There is nothing to build. Serve the folder with any static web server and open it. It uses three.js, which is included in `vendor/` (see `vendor/THREE-LICENSE`).

## Tests

- `node test/nights.test.mjs 3` drives a whole night with an automatic valet.
- `node test/rules.test.mjs` checks the rules, bays, items and daily puzzles, and `node test/hill.test.mjs` checks the ramp.
- `node test/ui.mjs keys` (or `phone`, `flow`, `extras`) presses real keys and buttons in a browser. It needs Playwright.

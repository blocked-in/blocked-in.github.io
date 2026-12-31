# Boxed In

A 3D parking game about a grand hotel, a garage that is far too small, and the consequences of your own parking.

**Play:** https://blocked-in.github.io/

You are the night valet at the Grand Palisade. Guests hand you their keys, you put their cars somewhere, and every car stays exactly where you left it. Later they want them back, in an order you can only partly predict.

## What is here

Deck One, nights 1 to 6: one flat floor, four pillars, twelve bays and one ramp. Seven vehicles, up to fifteen cars a night.

- **Arrivals, the lull, departures.** The same garage passes through all three.
- **The door rule.** Doors need room. If yours is blocked, you climb across, crawl out of the back or wriggle through the window.
- **Key tags.** Guests hint at when they will leave. Mark the tag with your guess.
- **Tips.** Speed and condition decide them. Dents stay, and regulars bring theirs back.

## Running it

There is nothing to build. Serve the folder with any static web server and open it. It uses three.js, which is included in `vendor/` (see `vendor/THREE-LICENSE`).

## Tests

- `node test/nights.test.mjs 3` drives a whole night with an automatic valet.
- `node test/ui.mjs keys` (or `phone`, `flow`) presses real keys and buttons in a browser. It needs Playwright.

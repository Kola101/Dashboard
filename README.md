# My Home Dashboard

A smart-home dashboard that runs in any browser and is hosted free on GitHub Pages.
It runs on **demo data**, so it works without a Home Assistant in your house.

**Live:** https://kola101.github.io/dashboard/

Inspired by [NEOs Home Assistant Dashboard Kit](https://github.com/distinctperspective/neos-home-assistant-dashboard-kit)
(MIT), which builds native iPhone, Android, Mac and Apple TV apps. This project rebuilds the same idea, and the same
design tokens, as a plain web page you can read line by line.

## Screens

Home (house picture with live labels), Timeline, Doors, Climate, Lights, Energy, Family.
Tap a lock or garage to see the confirm sheet; try **Goodnight**.

## How it's built

```
fake-home-assistant.js   "the brain": states, template sensors, services   (Home Assistant's job)
        │  subscribeEntities(states)          ▲ callService(domain, service, data)
        ▼                                     │
app.js   keeps the latest states, picks the screen, turns taps into service calls
        │
views.js + house.js     states -> HTML/SVG (one function per screen)
format.js               states -> words, colors, icons (the only logic the app owns)
css/tokens.css          every color, size and radius, in one place
```

The rule this copies from the kit: **Home Assistant decides, the app displays.** Things like
"Everything is locked and closed" or "6 lights on" are computed in `fake-home-assistant.js` (as template sensors
would be in Home Assistant), never inside a screen.

## Run it on your computer

No build step. Any static server works:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

(Opening `index.html` directly from disk won't work, because browsers block ES modules on `file://`.)

## Connect a real Home Assistant (later)

Replace `js/fake-home-assistant.js` with a file that exports the same two functions using
[home-assistant-js-websocket](https://github.com/home-assistant/home-assistant-js-websocket):
`subscribeEntities(fn)` and `callService(domain, service, data)`. Map the entity ids in `views.js` to yours.
Never put a Home Assistant token in this public repository.

## Licenses

MIT. Design tokens follow NEOs Home Assistant Dashboard Kit (MIT, © distinctperspective).
Icons: Material Design Icons by Pictogrammers. See `LICENSE`.

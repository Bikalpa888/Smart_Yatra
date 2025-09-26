# Smart Tap Nepal – Mobile Frontend

Mobile-first HTML, CSS, and vanilla JavaScript prototype for the Smart Tap Nepal transit wallet. Every screen runs without external libraries and supports vibrant, dark, and high-contrast themes with localStorage persistence.

## Key Features
- Pure HTML/CSS/JS pages under `pages/` with a consistent sticky bottom navigation.
- Shared styling via `css/styles.css` (Inter as the universal font, layout, tokens, components) and `css/themes.css` (Vibrant, Dark, High-Contrast palettes using semantic HSL variables).
- Stateful UI managed in `js/state.js` with dummy data for cards, notifications, transactions, and preferences; interactive behaviours in `js/app.js`.
- Tap simulation, QR inspection countdown, fare calculator, top-up flow with receipt hand-off, and card management (add/set default/lock/rename/remove) all update the in-memory state.
- Layered gradients, animated buttons, and tilt/parallax hover states create a lively 3D presentation across dashboard/profile/shortcut cards.
- “Ride now, pay later” credit requests with one-week repayment tracking sit alongside traditional top-ups.
- Swap in your own profile photo (stored in `localStorage`) and see it reflected instantly across the UI.
- Accessibility touches: WCAG-friendly colour tokens, focus styles, reduced-motion preference toggle that persists, and countdown/alerts exposed via readable text.

## Project Structure
```
.
├── index.html                # Splash screen → login redirect
├── pages/                    # All app screens (dashboard, cards, tap, QR, etc.)
├── css/
│   ├── styles.css            # Core layout, components, utility styles
│   └── themes.css            # Theme overrides (Vibrant, Dark, High-Contrast)
├── js/
│   ├── app.js                # Page initialisers, event handling, theming
│   └── state.js              # Dummy data store, persistence helpers
└── assets/
    └── avatar-default.svg    # Placeholder profile graphic
```

## Usage
Open `index.html` (or any page under `pages/`) in a mobile-sized browser viewport. No build tooling or package installation is required.

The Settings screen controls:
- **Theme**: Vibrant, Dark, High-Contrast (saved in `localStorage`).
- **Language mock**: English / Nepali preference flag.
- **Reduced motion**: Disables animations immediately and persists across sessions.

Other interactive highlights:
- **Card Management**: Add, rename, lock/unlock, and set default cards.
- **Tap Simulator**: Trigger success/failure, auto-deduct fares, and log transactions.
- **Inspection QR**: 30-second auto-refresh countdown with manual refresh.
- **Top-up Flow**: Quick amounts, logo-backed payment radios, optional one-week credit, and success receipt view.
- **Tap-first Navigation**: Center-docked Tap button in the sticky nav keeps validation only a thumb away.
- **Transactions & Trip History**: Filter chips, receipt mock, and ride issue reporting.

## Development Notes
- The project uses semantic CSS variables (`--bg`, `--surface`, `--text`, etc.) to ensure contrast and simplify theming.
- All interactions run on client-side mock data – no network calls or external dependencies.
- When extending pages, re-use shared page structure (`.page`, `.page__header`, `.page__content`, `.bottom-nav`) for consistent spacing and focus handling.

Enjoy exploring the colourful Smart Tap Nepal prototype!

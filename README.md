# Square One: Chess Craft

A free, browser-based interactive chess trainer designed to take players from learning how the pieces move to club-ready tactics, endgames, opening repertoires, and full games against calibrated bots—no accounts, paywalls, or backend required.

**Play Live:** [lwturkjr.com/chess](https://lwturkjr.com/chess) *(update link once deployed)*

## Features

* **12-Chapter Interactive Curriculum:** Guided progression covering piece movement, basic checkmates, tactics (forks, pins, skewers, discovered attacks, zwischenzug), basic endgames, and an untagged **Club Readiness** final exam.
* **20-Drill Opening Repertoire:** Interactive lines across Beginner Traps (Scholar's Mate, Fried Liver), White Repertoire (Italian, Spanish, Traditional & Jobava London, Colle, English, Bird, Tayler), and Black Repertoire (Queen's Gambit Declined, Caro-Kann, French, Nimzo-Indian, Scandinavian & Modern Scandinavian, Dutch Defense, and Black-side Italian).
* **5-Tier Browser Bot Ladder:** Play full games locally in the browser with PGN export, Hint, Undo, W·D·L tracking, and custom match dialogue:
  * **Curious Novice (450)** — Beginner-friendly play with realistic opening variety.
  * **Tactical Learner (850)** — Spots basic tactics and punishes loose pieces.
  * **Club Challenger (1200)** — Principled opening guardrails and club-level middlegames.
  * **Tournament Tactician (1650)** — Sharp tactical calculation and solid conversions.
  * **Tony (1950)** — Boardwalk final boss with a strict *no takebacks* rule.
* **Study Tools & Progression:** Slide-over **Chess Field Guide** (algebraic notation cheat sheet + progressive glossary), post-level move notation breakdowns, practical chess mindset tips, star-unlocked cosmetics, and persistent local saves.

## How It Was Built

Built with **React, TypeScript, and Vite** using an AI-assisted development workflow in Google Labs Playground. I led product design, chess curriculum and level architecture, FEN/move-order validation, bot strength calibration and playtesting, visual/performance QA, and web deployment—demonstrating end-to-end delivery from concept to a live web application.

## Running Locally

Requires [Node.js (LTS)](https://nodejs.org/).

```bash
npm install
npm run dev
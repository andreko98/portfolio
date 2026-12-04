---
title: Bug Breaker
summary: A brick-breaking game where every brick is a bug in the code. Built with plain JavaScript and Canvas, no dependencies.
category: game
stack: [JavaScript, Canvas 2D, HTML, CSS]
demoPath: /bug-breaker/
thumbnail: ../../../assets/projects/bug-breaker.svg
thumbnailAlt: A paddle bouncing a ball against rows of colored bricks with bug icons.
publishedAt: 2026-12-04
featured: false
---

## The challenge

Build a pilot game that proves the portfolio format: an independent project, published on a
separate origin and run here inside an isolated iframe, downloaded only when the visitor asks.

## How it was built

- **Zero dependencies:** ES module JavaScript and Canvas 2D, under 100 KB in total.
- **Same speed on every screen:** the loop uses `requestAnimationFrame` with delta time, so the game plays the same at 60 Hz or 144 Hz.
- **Keyboard, mouse and touch.** The game pauses itself when the tab is hidden.
- **High score saved in the browser**, tolerating blocked storage.
- **Accessible:** honors `prefers-reduced-motion` and ships text instructions.

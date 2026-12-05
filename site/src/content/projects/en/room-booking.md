---
title: Room Booking
summary: A room booking system in Angular, with a weekly calendar, time-conflict rules, cancellation and an occupancy report.
category: system
stack: [Angular, TypeScript, Signals, Reactive Forms, Vitest]
demoPath: /room-booking/
thumbnail: ../../../assets/projects/room-booking.svg
thumbnailAlt: Dark weekly calendar with colored booking blocks at different times.
publishedAt: 2026-12-04
featured: false
---

## The challenge

Build a system with real business rules (not just screens) in the stack I use most at work,
running entirely in the browser, with no backend and no cost.

## How it was built

- **Modern Angular 22:** standalone components, no zone.js, state with signals and typed reactive
  forms.
- **Isolated, tested business rules:** business hours, 30-minute slots, minimum and maximum
  duration, room capacity and time conflicts live in pure functions covered by automated tests
  (Vitest).
- **Weekly calendar** with week navigation, a single-day view on mobile and a per-room occupancy
  report.
- **Data stays in your browser:** bookings are saved locally (fictitious sample data), tolerating
  blocked storage.
- **Accessible and bilingual:** keyboard navigation, visible focus, and text, dates and times in
  Portuguese or English.

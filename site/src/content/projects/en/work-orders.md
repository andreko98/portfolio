---
title: White-Label Work Orders in C#
summary: Work order system with per-company rules (approval limits, SLA and audit trail) written in C# and running in the browser with .NET on WebAssembly.
category: system
stack: [C#, .NET 10 (WebAssembly), xUnit, TypeScript, Vite]
demoPath: /work-orders/
thumbnail: ../../../assets/projects/work-orders.svg
thumbnailAlt: A work order moving from opened to approved, in field and completed, with an SLA badge.
publishedAt: 2026-12-04
featured: true
---

## The challenge

Work order systems often serve several companies with different rules: who must approve, how fast
each priority must be solved and what gets recorded. The goal was to show that with the stack I use
in production, C# and .NET, with no server and no cost.

## How it was built

- **Business rules in C#:** the domain runs on .NET 10 compiled to WebAssembly, right in the
  browser. The TypeScript interface only shows what the C# engine decides.
- **Real white-label:** switching company changes brand, colors and rules instantly. The same
  R$ 5,000 order needs approval in one company and is approved on opening in the other.
- **Controlled flow:** a state machine that rejects invalid transitions, SLA tracking (on track, at
  risk, overdue) and an immutable audit trail of every change.
- **Errors as results, not exceptions:** validations and transitions return typed codes, translated
  in the interface without exposing internals.
- **Tested:** rules covered with xUnit and the interface with Vitest, running together in CI.
- **Light and accessible:** the .NET runtime downloads only when the demo opens, data stays in your
  browser and the interface works by keyboard, in Portuguese or English.

---
title: Brazil Economic Dashboard
summary: A dashboard with real Central Bank of Brazil data (Selic rate, inflation, USD, EUR and unemployment), fetched straight from the public API into interactive charts.
category: dashboard
stack: [JavaScript, Chart.js, REST API, HTML, CSS]
demoPath: /economic-dashboard/
thumbnail: ../../../assets/projects/economic-dashboard.svg
thumbnailAlt: Dark dashboard with indicator cards, a line chart and a bar chart.
publishedAt: 2026-12-04
featured: false
---

## The challenge

Build a dashboard on real public data with no backend and no cost: the browser itself queries the
Central Bank of Brazil's Time Series Management System (SGS) API and turns the series into
indicators and charts.

## How it was built

- **Real data, no server:** six SGS series fetched in parallel, with timeouts and response
  validation.
- **Resilient:** if one series fails, only the cards and charts that depend on it show an error, with a retry option; if an older copy is cached in the browser, it is shown instead.
- **Gentle on the API:** responses are cached in the browser for a few hours, per period.
- **Derived indicator:** real interest rate computed from the Selic rate and 12-month inflation.
- **Accessible:** every chart has a text description and a table with the latest data; honors
  `prefers-reduced-motion`.
- **Bilingual:** text, numbers and dates formatted in Portuguese or English.

Data source: Central Bank of Brazil (SGS). Values are subject to revision by the source.

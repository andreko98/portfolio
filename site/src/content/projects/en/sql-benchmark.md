---
title: SQL & Index Benchmark
summary: A lab that runs SQLite in your browser to measure, on fictional data, how indexes, cursor pagination and query shape change the cost of queries.
category: dashboard
stack: [TypeScript, SQLite (WebAssembly), Web Worker, Vite, Vitest]
demoPath: /sql-benchmark/
thumbnail: ../../../assets/projects/sql-benchmark.svg
thumbnailAlt: SQL query with two timing bars, a long one without an index and a short one with it.
publishedAt: 2026-12-04
featured: true
---

## The challenge

Show in practice what hurts most in data-heavy systems: slow queries. With no server and no cost,
the browser itself builds a database with up to 250 thousand fictional service orders and measures
each query before and after an optimization.

## How it was built

- **Real SQLite in the browser:** the database runs as WebAssembly (sql.js) inside a Web Worker, so
  the page stays responsive while data is generated and queries are measured.
- **Classic performance scenarios:** single and composite indexes, column order, queries that cannot
  use an index, cursor pagination instead of OFFSET, N+1 versus JOIN, covering indexes and the cost
  indexes add to writes.
- **Honest measurement:** warm-up, repeated runs, median and P95, execution plan
  (`EXPLAIN QUERY PLAN`) and a check that both versions return exactly the same result.
- **Tested:** the deterministic data generator and every scenario are verified by automated tests
  (Vitest) running the same SQLite.
- **Accessible and bilingual:** results also as a table, keyboard navigation and texts in Portuguese
  or English.

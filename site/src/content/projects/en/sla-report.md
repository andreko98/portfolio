---
title: SLA Report API in ASP.NET Core
summary: ASP.NET Core API that builds a work-order SLA report in SQL Server through EF Core, with integration tests against a real SQL Server and recorded evidence of the SQL it sends.
category: system
stack: [C#, ASP.NET Core 10, EF Core 10, SQL Server, xUnit]
demoPath: /sla-report/
thumbnail: ../../../assets/projects/sla-report.svg
thumbnailAlt: An SLA report request with two bars, 5 rows read when SQL Server aggregates and 40,001 when the app does, and the same response.
publishedAt: 2026-12-05
featured: true
sourceUrl: https://github.com/andreko98/portfolio/tree/main/demos/sla-report
---

## The challenge

A report endpoint can get the same numbers in two ways: SQL Server groups and counts, or the app
reads every row and counts in C#. The response is identical, so the difference only shows in what
crosses from the database into the app. This project shows that on the server-side path, HTTP →
EF Core → SQL Server, with recorded evidence instead of claims.

## How it was built

- **ASP.NET Core 10 minimal API:** `GET /api/companies/{id}/sla-report?from=&to=` returns totals
  and per-priority counts (orders, completed, on time, late, open). Invalid input gets a 400
  `application/problem+json` before any query runs.
- **EF Core 10 on SQL Server:** one migration, and its idempotent script is applied twice to an
  empty database in the tests without changing anything the second time. The compatibility level
  is pinned so that SQL Server 2019 and 2025 get the same SQL; the CI job checks this by comparing
  the SQL generated against SQL Server 2025 with the SQL recorded on 2019.
- **One isolated change:** two versions of the report differ only in where the per-priority counts
  are computed. On the recorded dataset of 120,000 fictional orders, both send 2 queries and return
  the same body; the database version reads 5 rows into the app, the application version 40,001.
- **Integration tests against a real SQL Server:** WebApplicationFactory and xUnit cover success,
  validation errors, an empty period, an unknown company and equal results for both versions, each
  run on a throwaway database. See the
  [integration tests](https://github.com/andreko98/portfolio/tree/main/demos/sla-report/dotnet/SlaReport.Tests).
- **Evidence that CI checks:** the demo shows a file recorded by the tests and stamped with a hash
  of the sources. A separate CI job reruns the tests against SQL Server 2025 (Enterprise Developer
  edition) and fails if anything differs except timings and the server and runtime versions;
  package versions are compared too.
- **Light demo:** the page is static and shows recorded examples; it does not call a live API. For
  business rules such as approval limits, SLA and audit trail, see the
  [work orders demo](/en/projects/work-orders/).

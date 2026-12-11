# Verification kit

How to prove that the built portfolio works. Keep this file current: when a feature changes,
update its entry in the same commit.

## One command

```sh
npm ci
npm run verify   # format, lint, evidence check, astro check, tests, site build, demo builds, smoke (same as CI)
```

`verify` needs Node 22 and the .NET 10 SDK (see `demos/work-orders/global.json`). It does not need
SQL Server: the SLA report API has its own command, `npm run verify:api` (see SLA report API below).

`npm run smoke` alone re-checks an existing build (`npm run build && npm run build:demos`).
It fails when any of these is broken in `site/dist`:

- an internal `href`, `src`, `srcset`, `og:url`, `og:image`, `twitter:image`, sitemap or
  `robots.txt` URL that matches no file (case-sensitive), or a `#anchor` with no matching `id`;
- a page (except the 404 pages) without `pt-BR` and `en-US` alternates that exist and link back;
- a missing `404.html` (`pt-BR`), `en/404.html` (`en-US`) or `favicon.ico`;
- an `<img>` without `alt`; a page without exactly one `<h1>`, `<title>` and meta description;
- a demo embed whose path has no `index.html` in `demos/public`.

It does **not** check: external links, URLs inside CSS, client-side JavaScript, HTTP headers,
PDF or image contents, or whether texts are correct. Use the manual checks below for those.

## Launch locally

The built site and the demos run on two origins, as in production. The site **must** be on port
4321: `demos/public/_headers` only allows that local origin to frame the demos.

```sh
# 1. Build, pointing the site at the local demos (PowerShell: $env:PUBLIC_DEMOS_URL='http://localhost:8788')
PUBLIC_DEMOS_URL=http://localhost:8788 npm run build
npm run build:demos

# 2. Terminal A: site        3. Terminal B: demos
npx wrangler@4 dev --config site/wrangler.jsonc --port 4321
npx wrangler@4 dev --config demos/wrangler.jsonc --port 8788
```

Instead of the shell variable you can set `PUBLIC_DEMOS_URL` in a `.env` file at the repo root (see
`.env.example`); shell variables win over the file. Delete or edit it to build for production URLs.
`wrangler` is not a project dependency; `npx` downloads it on first use. It applies `_headers`
and the 404 handling like the deployed Worker. For editing (not for proof) use `npm run dev`.

Never run `wrangler deploy` as part of verification.

## Feature map

Base URLs: site `http://localhost:4321`, demos `http://localhost:8788`.
In PowerShell use `curl.exe` instead of `curl`.

### Home, PT and EN

- **Does:** hero, stats, tech strip, About, Experience, Skills, 3 featured projects, Education,
  contact.
- **Run:** open `/` and `/en/`.
- **Proof:** one `<h1>` "André Koschnik". Section headings, in order: Sobre, Experiência,
  Habilidades, Projetos em destaque, Formação, Vamos conversar (EN: About, Experience, Skills,
  Featured projects, Education, Let's talk). Three featured cards: SLA report, SQL
  benchmark, work orders. The header links About/Experience/Skills scroll to their sections
  (hidden on screens narrower than 48rem). Sections slide up as they enter the viewport but are
  never faded (effective `opacity` 1 at first paint); with `prefers-reduced-motion: reduce` the
  `.reveal` elements have `animation-name: none`. Lighthouse desktop accessibility on `/` and
  `/en/`: 100.

### Projects list, PT and EN

- **Does:** lists every project; category buttons filter the cards.
- **Run:** open `/projetos/` and `/en/projects/`.
- **Proof:** 7 cards. Clicking "Jogo" / "Game" leaves only "PortMMO" and "Bug Breaker" and sets
  that button to `aria-pressed="true"`; "Todos" / "All" brings back all 7. Cumulative layout
  shift is 0 on a slow load (the filter row is there from the first paint). With JavaScript
  disabled the filters are hidden and all 7 cards show.
- **External project:** a project with `liveUrl` instead of `demoPath` (today only PortMMO) has no
  page of its own. Clicking its card opens `https://portmmo.andrekosch98.workers.dev/` in a new
  tab and the list stays open in the first tab. Its link has `target="_blank" rel="noopener"`
  and its accessible name ends with "(abre em nova aba)" / "(opens in a new tab)". The card
  image is a screenshot of the game in the page language (Campina Orvalhada / Dewy Meadow).

### Project pages, PT and EN

- **Does:** title, summary, stack, demo player and write-up.
- **Run:** open `/projetos/<slug>/` and `/en/projects/<slug>/` for `bug-breaker`,
  `economic-dashboard`, `room-booking`, `sla-report`, `sql-benchmark`, `work-orders`.
- **Proof:** HTTP 200 and the `<h1>` is the project title in the page language. Before "Run
  project" is clicked the page has no `<iframe>`.

### Demo embeds

- **Does:** on click, loads the demo from the demos origin in a sandboxed iframe, in the page
  language (`?lang=pt|en`).
- **Run:** on each project page click "Executar projeto" / "Run project".
- **Proof:** an `iframe.demo__frame` appears with `src` on `localhost:8788`, a "Tela cheia" /
  "Full screen" button shows up, the browser console has no errors, and the frame shows:

| Demo                 | PT, inside the frame                              | EN, inside the frame                           |
| -------------------- | ------------------------------------------------- | ---------------------------------------------- |
| `bug-breaker`        | button "Começar"                                  | "Original breakout"                            |
| `economic-dashboard` | "Indicadores-chave" with Selic and IPCA values    | "Key indicators" with Selic and IPCA values    |
| `room-booking`       | "Agenda semanal" with a Monday to Friday grid     | "Weekly schedule" with a Monday to Friday grid |
| `sla-report`         | badge "gravado", "Resultado vindo do banco" table | badge "recorded", "Result from the database"   |
| `sql-benchmark`      | "ordens de serviço fictícias, geradas em … ms"    | "fictional service orders, generated in … ms"  |
| `work-orders`        | "Ordens de Serviço White-Label" and company rules | "White-Label Work Orders" and company rules    |

`economic-dashboard` calls the Banco Central API from the browser, so it needs internet access.
`work-orders` downloads the .NET runtime first; give it a few seconds. `sla-report` only reads its
own `evidence.json`; it never calls the API.

Links that open a new tab work from inside the frame (the sandbox has `allow-popups` and
`allow-popups-to-escape-sandbox`, and nothing else beyond scripts, same-origin and forms): in
`sla-report`, "API source code" / "Código da API" opens GitHub in a new tab; in
`economic-dashboard`, the footer link opens the Banco Central SGS site. The portfolio tab stays put.

### Language switcher

- **Does:** the PT/EN button in the header opens the same page in the other language.
- **Run:** click it on `/`, `/projetos/` and any project page, in both directions.
- **Proof:** `/` ⇄ `/en/`, `/projetos/` ⇄ `/en/projects/`, `/projetos/<slug>/` ⇄
  `/en/projects/<slug>/`, and `<html lang>` flips between `pt-BR` and `en-US`. The link's
  accessible name starts with its visible text ("EN: Read this page in English", "PT: Ler esta
  página em português"), so voice control can "click EN" (Lighthouse
  `label-content-name-mismatch` passes).

### CV downloads

- **Does:** "Baixar CV (PDF)" on `/`, "Download résumé (PDF)" on `/en/`.
- **Run:** `curl -sI http://localhost:4321/cv/andre-koschnik-cv-pt.pdf` (and `-en.pdf`).
- **Proof:** `200`, `Content-Type: application/pdf`; each home page links its own language and the
  link has the `download` attribute.

### Social preview, sitemap and robots

- **Does:** Open Graph/Twitter image per language, sitemap with language alternates, robots file.
- **Run:** `curl -s http://localhost:4321/robots.txt`, `.../sitemap-index.xml`,
  `.../sitemap-0.xml`, `curl -sI .../og/og-pt.png` (and `og-en.png`).
- **Proof:** robots allows `/` and names `sitemap-index.xml`; `sitemap-0.xml` has one `<loc>` per
  page except 404 (16 today); both images are `200 image/png`, 1200×630. PT pages reference
  `og-pt.png`, EN pages `og-en.png`. URLs use `SITE_URL` (production by default).

### 404 pages, PT and EN

- **Does:** unknown URLs get a "not found" page; Cloudflare serves the nearest `404.html`, so URLs
  under `/en/` get the English one (`english-404` hook in `site/astro.config.mjs`).
- **Run:** `curl -s -o /dev/null -w "%{http_code}" http://localhost:4321/nao-existe` and
  `.../en/nao-existe`, then open both.
- **Proof:** both `404`. `/nao-existe`: title and `<h1>` "Página não encontrada", links to `/` and
  `/en/`. `/en/nao-existe`: `<html lang="en-US">`, title and `<h1>` "Page not found", link to
  `/en/`. Neither built file has a `canonical` link or `og:url`. Needs `wrangler dev`: the Astro
  dev and preview servers do not pick the nested page.

### Favicon

- **Does:** pages link `favicon.svg`; `favicon.ico` (16, 32 and 48 px, rendered from the SVG) answers
  clients that request that path directly.
- **Run:** `curl -sI http://localhost:4321/favicon.ico`.
- **Proof:** `200`, an `image/...` content type. Regenerate the file if the SVG changes.

### Headers

- **Does:** security headers from the `_headers` files.
- **Run:** `curl -sI http://localhost:4321/` and `curl -sI http://localhost:8788/bug-breaker/`.
- **Proof:** the site sends `Content-Security-Policy: frame-ancestors 'none'`; the demos send a
  `frame-ancestors` list that includes the portfolio and `http://localhost:4321`. Both send
  `Strict-Transport-Security: max-age=31536000; includeSubDomains` exactly once.

## Domain tests

`npm test` runs the site, room booking, SQL benchmark and work orders tests (including xUnit).
`bug-breaker` and `economic-dashboard` have no automated tests: use the demo embed check.

## SLA report API

The API in `demos/sla-report/dotnet` is never deployed; its demo page shows evidence that its
integration tests recorded against a real SQL Server.

- **Does:** `GET /api/companies/{id}/sla-report?from=&to=[&aggregation=database|application]`
  through EF Core to SQL Server; the tests also record `demos/public/sla-report/evidence.json`.
- **Run:** with the .NET 10 SDK and a SQL Server the tests may create and drop databases on, for
  example LocalDB:

  ```sh
  SLA_SQL_CONNECTION='Server=(localdb)\MSSQLLocalDB;Integrated Security=true;TrustServerCertificate=true' npm run verify:api
  ```

- **Proof:** it prints `no pending model changes OK`, `idempotent migration script OK`, `Passed!`
  with 0 failed, and `evidence: deterministic fields match the committed evidence`, and exits 0.
  No `sla_*` database is left on the server. CI runs the same command in the `api` job against
  a pinned SQL Server 2025 container with `MSSQL_PID: EnterpriseDeveloper` (2025 lists
  `EnterpriseDeveloper` and `StandardDeveloper`, no plain `Developer`).
- **Update the evidence** after changing the API or its tests: `npm run verify:api -- --update`
  (optionally with `SLA_MACHINE_LABEL` describing the machine), then commit `evidence.json`.
  `npm run verify` fails while the committed file was recorded from other sources ("stale"), and
  when the PT/EN project texts or the thumbnail quote a number (orders, queries, rows read) that
  differs from it ("must say …"). Update those texts in the same commit as the evidence.

## Clean up

1. Stop both `wrangler` processes (Ctrl+C). If they were started in the background, make sure
   nothing still listens on ports 4321 and 8788: on Windows, `workerd.exe` can outlive its parent.
2. Rebuild with `npm run build` so `site/dist` no longer points at the local demos.
3. Build output and `.wrangler/` folders are git-ignored; `git status` should show no changes.

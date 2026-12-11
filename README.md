# Portfólio — André Koschnik

Site pessoal bilíngue (PT/EN) com informações profissionais e uma vitrine de mini-projetos
(jogos, dashboards, sistemas) que rodam direto no navegador, sem login e sem custo de hospedagem.

| Pasta    | O que é                                                   | Publicado em                                        |
| -------- | --------------------------------------------------------- | --------------------------------------------------- |
| `site/`  | Portfólio em [Astro](https://astro.build), 100% estático  | `https://andrekosch.andrekosch98.workers.dev`       |
| `demos/` | Mini-projetos estáticos, embutidos no site via `<iframe>` | `https://andrekosch-demos.andrekosch98.workers.dev` |

As demos ficam em outra origem de propósito: isoladas do portfólio, mas com acesso ao próprio
`localStorage`. Veja [`demos/README.md`](demos/README.md) para adicionar um projeto.

## Requisitos

- Node.js 22.23+ (veja `.nvmrc`)
- SDK do .NET 10 para compilar as demos (veja `demos/work-orders/global.json`)
- Só para `npm run verify:api`: um SQL Server onde os testes possam criar e apagar bancos (por
  exemplo LocalDB), em `SLA_SQL_CONNECTION`

## Rodar localmente

```sh
npm install
cp .env.example .env   # opcional: aponte PUBLIC_DEMOS_URL para as demos locais
npm run dev            # portfólio em http://localhost:4321

# demos (outro terminal)
npm run build:demos    # gera as demos com build, que não são versionadas
npx wrangler pages dev demos/public --port 8788
```

## Scripts

| Comando              | Ação                                                                      |
| -------------------- | ------------------------------------------------------------------------- |
| `npm run dev`        | Servidor de desenvolvimento do portfólio                                  |
| `npm run build`      | Build estático em `site/dist/`                                            |
| `npm run check`      | Checagem de tipos e de conteúdo (`astro check`)                           |
| `npm test`           | Testes unitários (`node:test`)                                            |
| `npm run lint`       | ESLint (inclui regras de acessibilidade)                                  |
| `npm run format`     | Prettier                                                                  |
| `npm run smoke`      | Checa o site gerado (veja [`VERIFY.md`](VERIFY.md))                       |
| `npm run verify`     | Tudo acima e os builds, como no CI                                        |
| `npm run verify:api` | API de relatório de SLA contra um SQL Server real, como o job `api` do CI |

## Conteúdo

- Perfil: `site/src/content/profile/{pt,en}.yaml`
- Projetos: `site/src/content/projects/{pt,en}/<slug>.md` (schema em `site/src/content.config.ts`).
  Cada projeto tem `demoPath` (demo embutida, com página própria) ou `liveUrl` (site próprio em
  https: o card abre direto em nova aba, sem página), nunca os dois.
- Textos de interface: `site/src/i18n/ui.ts`

## Deploy (Cloudflare Workers com static assets)

Dois Workers conectados a este repositório (Workers & Pages → Create → Import a repository),
ambos com _root directory_ na raiz do repo (o `package-lock.json` do monorepo fica lá). A pasta
publicada vem de `site/wrangler.jsonc` e `demos/wrangler.jsonc`.

| Worker             | Build command         | Deploy command                                      | Preview command                                      | Variáveis de build                                    |
| ------------------ | --------------------- | --------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------- |
| `andrekosch`       | `npm run build`       | `npx wrangler deploy --config site/wrangler.jsonc`  | `npx wrangler preview --config site/wrangler.jsonc`  | `NODE_VERSION=22`, `SITE_URL=…`, `PUBLIC_DEMOS_URL=…` |
| `andrekosch-demos` | `npm run build:demos` | `npx wrangler deploy --config demos/wrangler.jsonc` | `npx wrangler preview --config demos/wrangler.jsonc` | `NODE_VERSION=22`                                     |

O nome do Worker no painel precisa ser igual ao `name` do `wrangler.jsonc`. Ao trocar de domínio,
atualize `SITE_URL`, `PUBLIC_DEMOS_URL` e o `frame-ancestors` de `demos/public/_headers`.

# Portfólio — André Kosch

Site pessoal bilíngue (PT/EN) com informações profissionais e uma vitrine de mini-projetos
(jogos, dashboards, sistemas) que rodam direto no navegador, sem login e sem custo de hospedagem.

| Pasta    | O que é                                                   | Publicado em                         |
| -------- | --------------------------------------------------------- | ------------------------------------ |
| `site/`  | Portfólio em [Astro](https://astro.build), 100% estático  | `https://andrekosch.pages.dev`       |
| `demos/` | Mini-projetos estáticos, embutidos no site via `<iframe>` | `https://andrekosch-demos.pages.dev` |

As demos ficam em outra origem de propósito: isoladas do portfólio, mas com acesso ao próprio
`localStorage`. Veja [`demos/README.md`](demos/README.md) para adicionar um projeto.

## Requisitos

- Node.js 22.23+ (veja `.nvmrc`)

## Rodar localmente

```sh
npm install
cp .env.example .env   # opcional: aponte PUBLIC_DEMOS_URL para as demos locais
npm run dev            # portfólio em http://localhost:4321
npx wrangler pages dev demos/public --port 8788   # demos (outro terminal)
```

## Scripts

| Comando          | Ação                                            |
| ---------------- | ----------------------------------------------- |
| `npm run dev`    | Servidor de desenvolvimento do portfólio        |
| `npm run build`  | Build estático em `site/dist/`                  |
| `npm run check`  | Checagem de tipos e de conteúdo (`astro check`) |
| `npm test`       | Testes unitários (`node:test`)                  |
| `npm run lint`   | ESLint (inclui regras de acessibilidade)        |
| `npm run format` | Prettier                                        |
| `npm run verify` | Tudo acima, como no CI                          |

## Conteúdo

- Perfil: `site/src/content/profile/{pt,en}.yaml`
- Projetos: `site/src/content/projects/{pt,en}/<slug>.md` (schema em `site/src/content.config.ts`)
- Textos de interface: `site/src/i18n/ui.ts`

## Deploy (Cloudflare Pages)

Dois projetos Pages conectados a este repositório, ambos com _root directory_ na raiz do repo
(o `package-lock.json` do monorepo fica lá):

| Projeto            | Build command   | Output directory | Variáveis de ambiente                                                    | Watch paths (include)                         |
| ------------------ | --------------- | ---------------- | ------------------------------------------------------------------------ | --------------------------------------------- |
| `andrekosch`       | `npm run build` | `site/dist`      | `NODE_VERSION=22`, `PUBLIC_DEMOS_URL=https://andrekosch-demos.pages.dev` | `site/*`, `package.json`, `package-lock.json` |
| `andrekosch-demos` | _(vazio)_       | `demos/public`   | `SKIP_DEPENDENCY_INSTALL=1`                                              | `demos/*`                                     |

Se o Cloudflare atribuir outro subdomínio (nome já em uso), atualize `site` em
`site/astro.config.mjs`, `PUBLIC_DEMOS_URL` e o `frame-ancestors` de `demos/public/_headers`.

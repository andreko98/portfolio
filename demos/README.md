# Demos

Mini-projetos publicados numa origem separada (`andrekosch-demos.andrekosch98.workers.dev`) e embutidos no
portfólio por `<iframe sandbox>`. Por estarem em outro site, não têm acesso a cookies nem ao
storage do portfólio, e vice-versa.

## Adicionar um projeto

1. Crie `demos/public/<slug>/` com o build estático do projeto (`index.html` na raiz da pasta).
   Se o projeto tiver build (Vite, etc.), mantenha o código-fonte em `demos/<slug>/` e
   gere a saída em `demos/public/<slug>/` (por exemplo, com `build.outDir` do Vite e `base: './'`).
2. Use apenas caminhos relativos e nenhum segredo: tudo aqui é público. Todas as demos
   compartilham a mesma origem (e o mesmo `localStorage`): prefixe chaves com o slug
   (`<slug>:chave`) e nunca guarde dados sensíveis.
3. Leia o idioma em `?lang=pt|en` (padrão `pt`).
4. Cadastre o projeto no portfólio em `site/src/content/projects/pt/<slug>.md` e `en/<slug>.md`,
   com `demoPath: /<slug>/`.

## Checklist de aceite

- [ ] Funciona em desktop e mobile (teclado, mouse e toque), dentro e fora do iframe.
- [ ] Sem dependências ou requisições externas desnecessárias; peso razoável (ideal < 1 MB).
- [ ] Sem `alert()`/`confirm()`/`prompt()`: o iframe não libera `allow-modals`; use diálogos na página.
- [ ] Acesso a `localStorage`/IndexedDB envolto em `try/catch` (pode estar bloqueado em iframe).
- [ ] Respeita `prefers-reduced-motion`; textos com contraste AA.
- [ ] Licenças de assets e dependências compatíveis com publicação.

## Projetos com build (Angular)

O código-fonte fica em `demos/<slug>/` (workspace npm da raiz) e o build gera
`demos/public/<slug>/`, que não é versionado. `npm run build:demos` na raiz compila tudo; o Worker
`andrekosch-demos` roda esse comando a cada deploy. Para servir localmente, rode o build antes do
`wrangler dev`.

## Bibliotecas de terceiros

Ficam em `demos/public/vendor/<lib>-<versão>/` (arquivo distribuído oficial + licença), servidas
com cache imutável. Para atualizar, crie uma pasta com a nova versão em vez de sobrescrever.
Fora do lint e do Prettier.

## Rodar localmente

```sh
npx wrangler dev --config demos/wrangler.jsonc --port 8788
```

e no portfólio defina `PUBLIC_DEMOS_URL=http://localhost:8788` no arquivo `.env`.

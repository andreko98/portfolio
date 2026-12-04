# Benchmark SQL & Índices

Mini-projeto do portfólio: SQLite (sql.js, WebAssembly) rodando num Web Worker, com dados
fictícios gerados no navegador, para comparar consultas antes e depois de índices.

Comandos (na raiz do repositório):

- `npm run dev -w demos/sql-benchmark`: servidor de desenvolvimento.
- `npm run test -w demos/sql-benchmark`: testes (Vitest, sql.js roda também no Node).
- `npm run build:demos`: gera `demos/public/sql-benchmark/` (ignorado no git; buildado no deploy).

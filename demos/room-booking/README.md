# Agenda de Salas (Angular)

Mini-projeto do portfólio: reservas de salas com calendário semanal e regras de conflito.
Roda só no navegador; os dados ficam no `localStorage` do visitante.

```sh
npm run start -w demos/room-booking   # dev server em http://localhost:4200
npm run build -w demos/room-booking   # gera demos/public/room-booking/ (não versionado)
npm run test -w demos/room-booking    # testes (Vitest)
```

O build é feito no deploy do Worker `andrekosch-demos` (`npm run build:demos` na raiz).

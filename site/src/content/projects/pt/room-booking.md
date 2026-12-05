---
title: Agenda de Salas
summary: Sistema de reservas de salas em Angular, com agenda semanal, regras de conflito de horário, cancelamento e relatório de ocupação.
category: system
stack: [Angular, TypeScript, Signals, Reactive Forms, Vitest]
demoPath: /room-booking/
thumbnail: ../../../assets/projects/room-booking.svg
thumbnailAlt: Agenda semanal escura com blocos coloridos de reservas em diferentes horários.
publishedAt: 2026-12-04
featured: false
---

## O desafio

Construir um sistema com regras de negócio reais (não só telas) na stack que mais uso no dia a dia,
rodando inteiro no navegador, sem backend e sem custo.

## Como foi feito

- **Angular 22 moderno:** componentes standalone, sem zone.js, estado com _signals_ e formulários
  reativos tipados.
- **Regras de negócio isoladas e testadas:** horário comercial, blocos de 30 minutos, duração
  mínima e máxima, capacidade da sala e conflito de horário ficam em funções puras cobertas por
  testes automatizados (Vitest).
- **Agenda semanal** com navegação entre semanas, visão de um dia no celular e relatório de
  ocupação por sala.
- **Dados no seu navegador:** as reservas ficam salvas localmente (dados de exemplo fictícios), com
  tolerância a armazenamento bloqueado.
- **Acessível e bilíngue:** navegação por teclado, foco visível e textos, datas e horários em
  português ou inglês.

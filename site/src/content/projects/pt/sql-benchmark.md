---
title: Benchmark SQL & Índices
summary: Laboratório que roda SQLite no seu navegador para medir, com dados fictícios, como índices, paginação por cursor e a forma da consulta mudam o custo de queries.
category: dashboard
stack: [TypeScript, SQLite (WebAssembly), Web Worker, Vite, Vitest]
demoPath: /sql-benchmark/
thumbnail: ../../../assets/projects/sql-benchmark.svg
thumbnailAlt: Consulta SQL com duas barras de tempo, uma longa sem índice e uma curta com índice.
publishedAt: 2026-12-04
featured: true
---

## O desafio

Mostrar na prática o que mais pesa em sistemas com muitos dados: consultas lentas. Sem servidor e
sem custo, o próprio navegador cria um banco com até 250 mil ordens de serviço fictícias e mede
cada consulta antes e depois de uma otimização.

## Como foi feito

- **SQLite de verdade no navegador:** o banco roda em WebAssembly (sql.js) dentro de um Web Worker,
  então a página continua responsiva enquanto os dados são gerados e as consultas medidas.
- **Cenários clássicos de performance:** índice simples e composto, ordem das colunas, consultas
  que não usam índice, paginação por cursor em vez de OFFSET, N+1 contra JOIN, índice de cobertura
  e o custo que os índices trazem para a escrita.
- **Medição honesta:** aquecimento, várias execuções, mediana e P95, plano de execução
  (`EXPLAIN QUERY PLAN`) e verificação de que as duas versões retornam exatamente o mesmo resultado.
- **Testado:** gerador de dados determinístico e cada cenário verificados com testes automatizados
  (Vitest) rodando o mesmo SQLite.
- **Acessível e bilíngue:** resultados também em tabela, navegação por teclado e textos em
  português ou inglês.

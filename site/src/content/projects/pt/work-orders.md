---
title: Ordens de Serviço White-Label em C#
summary: Sistema de ordens de serviço com regras por empresa (alçada de aprovação, SLA e auditoria) escritas em C# e rodando no navegador com .NET em WebAssembly.
category: system
stack: [C#, .NET 10 (WebAssembly), xUnit, TypeScript, Vite]
demoPath: /work-orders/
thumbnail: ../../../assets/projects/work-orders.svg
thumbnailAlt: Ordem de serviço passando por aberta, aprovada, em campo e concluída, com um selo de SLA.
publishedAt: 2026-12-04
featured: true
---

## O desafio

Sistemas de ordens de serviço costumam atender várias empresas com regras diferentes: quem precisa
aprovar, em quanto tempo cada prioridade deve ser resolvida e o que fica registrado. A ideia era
mostrar isso com a mesma stack que uso em produção, C# e .NET, sem servidor e sem custo.

## Como foi feito

- **Regras de negócio em C#:** o domínio roda em .NET 10 compilado para WebAssembly, direto no
  navegador. A interface em TypeScript só exibe o que o motor C# decide.
- **White-label de verdade:** trocar de empresa muda marca, cores e regras na hora. A mesma OS de
  R$ 5.000 exige aprovação em uma empresa e é aprovada na abertura na outra.
- **Fluxo controlado:** máquina de estados que recusa transições inválidas, cálculo de SLA (no
  prazo, em risco, atrasada) e trilha de auditoria imutável de cada mudança.
- **Erros como resultado, não exceção:** validações e transições retornam códigos tipados,
  traduzidos na interface sem expor detalhes internos.
- **Testado:** regras cobertas com xUnit e interface com Vitest, rodando juntos no CI.
- **Leve e acessível:** o runtime .NET só é baixado ao abrir o demo, os dados ficam no seu
  navegador e a interface funciona por teclado, em português ou inglês.

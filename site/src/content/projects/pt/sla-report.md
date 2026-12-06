---
title: API de Relatório de SLA em ASP.NET Core
summary: API em ASP.NET Core que monta um relatório de SLA de ordens de serviço no SQL Server via EF Core, com testes de integração em SQL Server real e evidência gravada do SQL enviado.
category: system
stack: [C#, ASP.NET Core 10, EF Core 10, SQL Server, xUnit]
demoPath: /sla-report/
thumbnail: ../../../assets/projects/sla-report.svg
thumbnailAlt: Requisição de relatório de SLA com duas barras, 5 linhas lidas quando o SQL Server agrega e 40.001 quando a aplicação agrega, e a mesma resposta.
publishedAt: 2026-12-05
featured: true
sourceUrl: https://github.com/andreko98/portfolio/tree/main/demos/sla-report
---

## O desafio

Um endpoint de relatório pode chegar aos mesmos números de duas formas: o SQL Server agrupa e
conta, ou a aplicação lê todas as linhas e conta em C#. A resposta é idêntica, então a diferença só
aparece no que sai do banco para a aplicação. Este projeto mostra isso no caminho do servidor,
HTTP → EF Core → SQL Server, com evidência gravada em vez de promessas.

## Como foi feito

- **API mínima em ASP.NET Core 10:** `GET /api/companies/{id}/sla-report?from=&to=` devolve
  totais e contagens por prioridade (ordens, concluídas, no prazo, atrasadas, abertas). Entrada
  inválida recebe 400 `application/problem+json` antes de qualquer consulta.
- **EF Core 10 no SQL Server:** uma migration, e o script idempotente é aplicado duas vezes num
  banco vazio nos testes sem mudar nada na segunda vez. O nível de compatibilidade é fixo para que
  o SQL Server 2019 e o 2025 recebam o mesmo SQL; o job de CI confere isso comparando o SQL gerado
  contra o SQL Server 2025 com o SQL gravado no 2019.
- **Uma única mudança isolada:** duas versões do relatório só diferem em onde as contagens por
  prioridade são calculadas. Nos dados gravados, 120.000 ordens fictícias, as duas enviam 2
  consultas e devolvem o mesmo corpo; a versão no banco lê 5 linhas para a aplicação, a versão na
  aplicação lê 40.001.
- **Testes de integração em SQL Server real:** WebApplicationFactory e xUnit cobrem sucesso, erros
  de validação, período vazio, empresa inexistente e resultados iguais nas duas versões, cada
  execução num banco descartável. Veja os
  [testes de integração](https://github.com/andreko98/portfolio/tree/main/demos/sla-report/dotnet/SlaReport.Tests).
- **Evidência conferida pelo CI:** o demo mostra um arquivo gravado pelos testes e carimbado com um
  hash das fontes. Um job de CI separado roda os testes de novo contra o SQL Server 2025 (edição
  Enterprise Developer) e falha se algo mudar além dos tempos e das versões de servidor e de
  runtime; as versões dos pacotes também são comparadas.
- **Demo leve:** a página é estática e mostra exemplos gravados; ela não chama uma API ao vivo.
  Para regras de negócio como alçada de aprovação, SLA e auditoria, veja o
  [demo de ordens de serviço](/projetos/work-orders/).

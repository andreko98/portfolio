---
title: Painel Econômico do Brasil
summary: Dashboard com dados reais do Banco Central (Selic, IPCA, dólar, euro e desemprego), buscados direto da API pública e exibidos em gráficos interativos.
category: dashboard
stack: [JavaScript, Chart.js, API REST, HTML, CSS]
demoPath: /economic-dashboard/
thumbnail: ../../../assets/projects/economic-dashboard.svg
thumbnailAlt: Painel escuro com cartões de indicadores, um gráfico de linhas e um gráfico de barras.
publishedAt: 2026-12-04
featured: false
---

## O desafio

Montar um dashboard com dados públicos reais, sem backend e sem custo: o próprio navegador consulta
a API do Sistema Gerenciador de Séries Temporais (SGS) do Banco Central e transforma as séries em
indicadores e gráficos.

## Como foi feito

- **Dados reais, sem servidor:** seis séries do SGS buscadas em paralelo, com tempo limite e
  validação do formato da resposta.
- **Resiliente:** se uma série falhar, só os cartões e gráficos que dependem dela mostram erro, com opção de tentar de novo; se houver uma cópia antiga no navegador, ela é exibida no lugar.
- **Leve com a API:** respostas guardadas no navegador por algumas horas, por período consultado.
- **Indicador derivado:** juro real calculado a partir da Selic e do IPCA acumulado em 12 meses.
- **Acessível:** cada gráfico tem descrição em texto e uma tabela com os dados mais recentes;
  respeita `prefers-reduced-motion`.
- **Bilíngue:** textos, números e datas formatados em português ou inglês.

Fonte dos dados: Banco Central do Brasil (SGS). Valores sujeitos a revisão pela fonte.

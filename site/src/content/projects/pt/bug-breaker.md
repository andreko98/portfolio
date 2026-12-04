---
title: Bug Breaker
summary: Jogo de quebrar blocos em que cada bloco é um bug no código. Feito em JavaScript puro e Canvas, sem dependências.
category: game
stack: [JavaScript, Canvas 2D, HTML, CSS]
demoPath: /bug-breaker/
thumbnail: ../../../assets/projects/bug-breaker.svg
thumbnailAlt: Raquete rebatendo uma bola contra fileiras de blocos coloridos com ícones de bug.
publishedAt: 2026-12-04
featured: false
---

## O desafio

Criar um jogo piloto que prove o formato do portfólio: um projeto independente, publicado
em outra origem e executado aqui dentro de um iframe isolado, baixado só quando o visitante pede.

## Como foi feito

- **Zero dependências:** JavaScript em módulos ES e Canvas 2D, com menos de 100 KB no total.
- **Mesma velocidade em qualquer tela:** o loop usa `requestAnimationFrame` com _delta time_, então o jogo roda igual a 60 Hz ou 144 Hz.
- **Teclado, mouse e toque.** O jogo pausa sozinho quando a aba fica oculta.
- **Recorde salvo no navegador**, com tolerância a armazenamento bloqueado.
- **Acessível:** respeita `prefers-reduced-motion` e tem instruções em texto.

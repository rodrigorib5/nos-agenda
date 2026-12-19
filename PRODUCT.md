# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: React + Vite + TypeScript + Tailwind CSS v4 (mesmo stack de front que o Rodrigo já usa em outros projetos), PWA via vite-plugin-pwa, backend Supabase (Postgres + Auth por link mágico + Realtime + Edge Functions para push). Hospedagem estática no GitHub Pages, deploy por GitHub Actions.

## Users

Um casal (Rodrigo e a esposa) que divide a rotina. Cada um usa o próprio celular. O nome de cada pessoa é informado por ela mesma no primeiro login. Não há outros usuários: o app é privado para esse lar.

## Product Purpose

"Nós" é a agenda e a lista de tarefas compartilhada do casal. Resolve três momentos:
1. Olhar rápido no celular: "o que temos hoje / essa semana?" em poucos segundos.
2. Combinar planos juntos: ver quando os dois estão livres para marcar algo.
3. Lista de compras no mercado: usar com uma mão, marcando itens.

Sucesso: os dois abrem o app em vez de perguntar um ao outro "o que temos sábado?", e nenhum compromisso é esquecido.

## Positioning

Feito para exatamente duas pessoas. Cada evento é "meu", "dela" ou "nosso", e isso é a informação principal, não um detalhe. Diferente de Google Agenda (genérico, multiagendas, denso) e de apps de lista (sem agenda).

## Operating Context

Uso majoritário em celular, instalado na tela inicial (Android e iPhone), muitas vezes em pé, com uma mão, com pouco tempo. Mercado com sinal ruim: precisa funcionar offline. Uso em computador é secundário.

## Capabilities and Constraints

- Eventos: criar, editar, excluir; dono = pessoa A, pessoa B ou os dois; dia inteiro ou com horário; local e observação opcionais.
- Eventos recorrentes: diário, semanal, mensal, anual (aniversários, contas, academia).
- Lembretes por notificação push (Web Push). No iPhone só funciona com o app instalado na tela inicial (iOS 16.4+).
- Lista de tarefas compartilhada (compras e pendências da casa) com marcar/desmarcar.
- Offline: ver e criar sem internet, sincronizando depois.
- Login por link mágico de e-mail (Supabase Auth). Acesso restrito a um único lar.
- Sincronização em tempo real entre os dois aparelhos.
- Idioma: português do Brasil. Fuso: America/Sao_Paulo. Semana começa no domingo.
- GitHub Pages: só arquivos estáticos, repositório público; segredos nunca no front (apenas a chave anon do Supabase, protegida por RLS).

## Evidence on Hand

Nenhum conteúdo real ainda. Não inventar eventos, nomes ou dados de exemplo apresentados como reais.

## Product Principles

1. Hoje primeiro: abrir o app responde "o que temos agora" sem toque extra.
2. De quem é, à primeira vista: dono do evento legível sem ler texto.
3. Criar em segundos: um evento ou item de compra sai em poucos toques, com bons padrões.
4. Nunca perder nada: offline e sincronização são invisíveis e confiáveis.
5. Íntimo, não corporativo: é a casa de duas pessoas, não um software de produtividade.

## Accessibility & Inclusion

WCAG 2.2 AA. Alvos de toque de 44px+, uso com uma mão (ações principais na metade inferior da tela), respeitar prefers-reduced-motion e modo escuro do sistema. Cor de cada pessoa nunca é o único sinal (acompanha inicial/rótulo).

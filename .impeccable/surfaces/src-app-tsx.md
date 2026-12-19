---
version: 1
slug: "src-app-tsx"
primary_target: "src/App.tsx"
related_targets: []
---

# Surface brief: Nós (app inteiro)

Scope: o PWA inteiro (Agenda/Hoje, Mês, Listas, Nós/ajustes, editor de evento, login, onboarding).
Mode: Operate.
Audience/job: o casal, no celular, com uma mão: "o que temos hoje/essa semana", "quando estamos livres", lista de compras no mercado.
Constraints: PRODUCT.md. Light pelo cenário (celular de dia, mercado com luz fluorescente); dark segue o sistema (cama, à noite).

## Direction contract

THESIS: A agenda do casal como um piso de ladrilho hidráulico: cada dia é um ladrilho cujo desenho diz quem tem compromisso (quartos de círculo dele, quartos dela, losango central de "nós"). Recusa o padrão da categoria: grade branca com pontinhos coloridos.

OWN-WORLD: Cimento pigmentado fosco. Casca verde-garrafa (#1F4D3F) no topo; chão cimento claro (#E9E6E0); pigmentos de pessoa: ardósia azul (ele/pessoa 1), terracota (ela/pessoa 2), ocre (nós). Tinta grafite. Cantos de 3–10px, bordas finas de rejunte, sem brilho, sem vidro. Archivo (largura variável) como única família; numerais condensados e tabulares.

STORY: Abre e vê hoje: número do dia enorme, a semana em ladrilhos, a lista de hoje. Lê de quem é cada coisa pela cor e inicial. Toca + embaixo e cria em segundos. O que o outro mudou fica aceso até ser visto. Em Listas marca compras com uma mão, offline.

FIRST VIEWPORT: Cabeçalho verde-garrafa (dia em 76px condensado, dia da semana e mês à direita), faixa de 14 ladrilhos (esta semana e a próxima; dias passados recuam) com hoje contornado; abaixo, HOJE e depois só os próximos dias que têm eventos, com cartões (hora tabular, título, local, selo da pessoa). Mudança de 7 para 14 ladrilhos: na sexta e no sábado "essa semana" já passou quase toda, e a próxima semana é o que responde a olhada rápida e o combinar planos. AMANHÃ vira "próximo dia com eventos" para não gastar a tela com dias vazios. Barra inferior: Agenda, Mês, + central, Listas, Nós.

FORM: Grounded candidate 3 of 7 (ladrilho hidráulico), assigned by the roll. seed:c3986cbab7ef39ec. Raises: mudança persistente até ser vista (painel de embarque); hierarquia por escala (specimen); estado exato, evento pendente = ladrilho meio assentado (manual com abas); dia focado, resto recua (parede de streaming).

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

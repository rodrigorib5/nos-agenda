---
name: Nós
description: A agenda e as listas do casal, como um piso de ladrilho hidráulico.
colors:
  garrafa: "#1f4d3f"
  garrafa-2: "#2c5e4f"
  garrafa-tinta: "#f3f0e8"
  chao: "#e9e6e0"
  placa: "#f6f4ef"
  rejunte: "#d6d2c9"
  tinta: "#22231f"
  tinta-2: "#5b5a54"
  p1: "#3e6a8a"
  p2: "#b5462f"
  nos: "#d9a441"
  p1-suave: "#dde6ec"
  p2-suave: "#f1dfd8"
  nos-suave: "#f3e7cc"
  nos-tinta: "#22231f"
  erro: "#a3261b"
  foco: "#1f4d3f"
  acao: "#1f4d3f"
  ativo: "#1f4d3f"
typography:
  display-dia:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "76px"
    fontWeight: 800
    lineHeight: 0.82
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 78"
  display-marca:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 78"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 800
    lineHeight: 1
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.4
    fontFeature: "'tnum' 1"
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1.4
  hora:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.25
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 78"
  codigo:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.18em"
    fontVariation: "'wdth' 78"
rounded:
  ladrilho: "2px"
  selo: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  full: "9999px"
spacing:
  rejunte: "2px"
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.acao}"
    textColor: "{colors.garrafa-tinta}"
    rounded: "{rounded.lg}"
    typography: "{typography.title}"
    height: "48px"
  button-casca:
    backgroundColor: "{colors.garrafa-tinta}"
    textColor: "{colors.garrafa}"
    rounded: "{rounded.lg}"
    typography: "{typography.title}"
    height: "56px"
  button-fantasma:
    textColor: "{colors.ativo}"
    rounded: "{rounded.full}"
    padding: "0 12px"
    height: "44px"
  fab:
    backgroundColor: "{colors.acao}"
    textColor: "{colors.garrafa-tinta}"
    rounded: "{rounded.xl}"
    size: "58px"
  cartao-evento:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.lg}"
    padding: "12px"
  campo:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "48px"
  ladrilho-casca:
    backgroundColor: "{colors.garrafa-2}"
    textColor: "{colors.garrafa-tinta}"
    rounded: "{rounded.ladrilho}"
  ladrilho-chao:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.ladrilho}"
  selo-p1:
    backgroundColor: "{colors.p1}"
    textColor: "#ffffff"
    rounded: "{rounded.selo}"
    size: "28px"
  selo-p2:
    backgroundColor: "{colors.p2}"
    textColor: "#ffffff"
    rounded: "{rounded.selo}"
    size: "28px"
  selo-nos:
    backgroundColor: "{colors.nos}"
    textColor: "{colors.nos-tinta}"
    rounded: "{rounded.selo}"
    size: "28px"
  barra-inferior:
    backgroundColor: "{colors.placa}"
    textColor: "{colors.tinta-2}"
    height: "56px"
  barra-inferior-ativa:
    textColor: "{colors.ativo}"
---

# Design System: Nós

## Overview

**Creative North Star: "O Piso de Ladrilho Hidráulico"**

A agenda do casal é um piso de cimento pigmentado. Cada dia é um ladrilho, e o desenho do ladrilho diz de quem é o dia: quartos de círculo em ardósia nos cantos ↖↘ para a pessoa 1, quartos de círculo em terracota nos cantos ↗↙ para a pessoa 2, um losango ocre no centro para os dois. O app inteiro é feito desse material: uma casca verde-garrafa no topo (o rodapé de azulejo da cozinha), um chão de cimento claro, placas um pouco mais claras para os cartões, e rejunte fino entre tudo.

A superfície é fosca e plana. Não há brilho, vidro, gradiente nem sombra decorativa; a profundidade vem da troca de tom entre casca, chão e placa. A hierarquia vem da escala: o número do dia é enorme e condensado, o resto é tipografia de uso. A categoria costuma ser uma grade branca com pontinhos coloridos; o Nós recusa isso e põe a informação "de quem é" no próprio desenho do dia.

O tom é doméstico, não corporativo. Uma única família tipográfica (Archivo, de largura variável) carrega tudo, alternando entre a largura normal para leitura e a largura condensada para números.

**Key Characteristics:**
- Casca verde-garrafa no topo de toda tela; chão de cimento embaixo.
- Três pigmentos de pessoa (ardósia, terracota, ocre) sempre acompanhados de inicial ou forma.
- O ladrilho é a unidade visual: faixa de 14 dias na Agenda, grade do Mês, marca do app.
- Numerais condensados e tabulares; Archivo como única família.
- Fosco e plano: profundidade por tom, não por sombra.
- Claro por padrão, escuro seguindo o sistema, com os mesmos papéis de cor.

## Colors

Cimento pigmentado: neutros quentes e foscos, uma casca verde-garrafa, e três pigmentos reservados para dizer de quem é cada coisa.

### Primary
- **Verde-garrafa** (#1f4d3f; escuro #173b30): a casca do topo de todas as telas, o fundo das telas de entrada e o tom de ação (`--acao`), aba ativa e links (`--ativo`), foco (`--foco`).
- **Verde-garrafa claro** (#2c5e4f; escuro #22493d): ladrilho vazio sobre a casca, segmentado de abas, cartões de pessoa e campos sobre a casca.
- **Tinta da casca** (#f3f0e8; escuro #ecebe4): todo texto e ícone sobre verde-garrafa; fundo do botão principal quando o botão está sobre a casca.

### Secondary (pigmentos de pessoa)
- **Ardósia** (#3e6a8a; escuro #6f9bbb): pessoa 1. Quartos de círculo ↖↘ no ladrilho, selo com inicial.
- **Terracota** (#b5462f; escuro #d9775f): pessoa 2. Quartos de círculo ↗↙, selo com inicial.
- **Ocre** (#d9a441; escuro #e0b45a): os dois. Losango central do ladrilho, selo com losango vazado. Também a cor da seleção de texto (45% de opacidade).
- **Ardósia suave / Terracota suave / Ocre suave** (#dde6ec, #f1dfd8, #f3e7cc): fundo de um cartão alterado pela outra pessoa e ainda não visto, na cor de quem alterou.

### Neutral
- **Chão** (#e9e6e0; escuro #181915): fundo da página, das folhas e da barra de campo fixa.
- **Placa** (#f6f4ef; escuro #23241f): cartões, campos, barra inferior, ladrilho sobre o chão.
- **Rejunte** (#d6d2c9; escuro #34352f): todas as bordas e divisórias; trilho do interruptor desligado.
- **Grafite** (#22231f; escuro #ecebe4): texto principal. **Grafite 2** (#5b5a54; escuro #a9a79e): texto secundário, rótulos de campo, ícones inativos.
- **Erro** (#a3261b; escuro #f08a7e): mensagens de erro e a ação de apagar.

### Named Rules
**The Pigmento de Pessoa Rule.** Ardósia, terracota e ocre significam pessoa 1, pessoa 2 e os dois, e nada mais. Nunca usar esses pigmentos para estado, categoria ou decoração; e nunca sozinhos: sempre com inicial, losango ou posição no ladrilho.

**The Uma Casca Rule.** Verde-garrafa é a casca do topo e a cor de ação; aparece em um bloco por tela (a casca) mais os botões de ação. O corpo da tela é chão e placa.

## Typography

**Display / Body / Label Fonts:** Archivo (variável, peso 100–900, largura 62–125%), com fallback `ui-sans-serif, system-ui, sans-serif`. Uma família só. A classe `.condensado` fixa a largura em 78% para números grandes, horas, dias do ladrilho, selos e códigos; o corpo usa a largura normal. `font-variant-numeric: tabular-nums` vale para o documento inteiro.

### Hierarchy
- **Display do dia** (800, 76px, altura de linha 0.82, -0.03em, condensado): o número de hoje na casca da Agenda. Só um por tela.
- **Display da marca** (800, 64px, 0.9, -0.03em, condensado): o nome "Nós" na tela de entrada.
- **Headline** (800, 26px, 1): título das abas Listas, Nós e Mês na casca. Onboarding usa 32px.
- **Title** (700, 17px): título de folha, nome de pessoa, botões grandes. Título de evento no cartão: 600, 16px.
- **Body** (400, 16px, 1.4): texto corrido e campos (16px também evita o zoom do iOS). Secundário em 13–15px, Grafite 2.
- **Label** (700, 13px, Grafite 2): legenda de campo e título de grupo ("De quem é", "Quando"). Em caixa normal, sem espaçamento extra. Rótulo da barra inferior: 700, 11px.
- **Hora** (700, 17px, condensado, tabular): início do evento; fim em 500, 13px.
- **Código** (800, 30–40px, condensado, espaçamento 0.18–0.4em): código de convite e código de entrada, para ser lido e ditado.

**The Escala, Não Peso Rule.** A hierarquia vem de tamanho e largura (condensado contra normal), não de cor. Pesos ficam entre 400 e 800; títulos de seção são 14px negrito, não maiores.

## Layout

Coluna única para celular. Calha lateral de 16px (`px-4`) em todas as telas; casca com 16px de respiro inferior e área segura no topo (`max(env(safe-area-inset-top), 12px)`). Cartões empilhados com 8px entre si; seções de dia separadas por 24px. Ladrilhos em grade de 7 colunas com 2px de rejunte entre eles (faixa de 14 na Agenda, mês inteiro no Mês). A barra inferior fica fixa, limitada a 560px de largura e centrada no desktop, com área segura embaixo. Ações principais ficam na metade de baixo: botão + central, botões de folha no rodapé, campo de lista fixo logo abaixo da casca.

Ponto de quebra único: a partir de 640px a folha deixa de ser inferior e vira um diálogo centrado de 480px.

**The Rejunte Rule.** Ladrilhos se encostam com 2px de folga e cantos de 2px: é piso, não grade de botões. Nunca espaçar ladrilhos como cartões.

## Elevation & Depth

Plano por princípio. A profundidade vem do tom: casca verde-garrafa sobre chão, placa sobre chão, rejunte de 1px contornando placas. Folhas sobem sobre um véu escuro (`rgb(15 20 17 / 0.45)`), sem sombra própria.

**Shadow Vocabulary:**
- `0 6px 16px -4px rgb(31 77 63 / 0.55)`: somente o botão + central, que flutua 24px acima da barra inferior.
- `0 1px 3px rgb(0 0 0 / 0.25)`: somente o pino do interruptor.

**The Fosco Rule.** Cartões, campos, ladrilhos e barras não têm sombra, brilho, gradiente nem `backdrop-filter`. Se algo precisa se destacar, troca de tom ou ganha contorno.

## Shapes

Cantos pequenos e retos, como peças cortadas: 2px no ladrilho, 4px no selo e no pino do interruptor, 5px na caixa de marcar, 6px na marca e na aba segmentada interna, 8px em controles compactos e campos do editor, 10px em cartões, campos e botões, 14px no botão + central e no topo da folha. Pílula (`rounded-full`) só para botões fantasma, o sinal de sincronia e o trilho do interruptor. Bordas de 1px em Rejunte; tracejado significa "ainda não está aqui": evento só neste aparelho, dia livre convidando a marcar, convite pendente.

O desenho do ladrilho é geométrico e fixo: quadro 40×40, quartos de círculo de raio 17 nos cantos, losango de (20,4) a (36,20), miolo circular de raio 11 na cor do fundo onde o número assenta.

**The Tracejado Rule.** Borda tracejada é reservada a estado pendente ou vazio. Nunca como decoração.

## Components

### Ladrilho (componente assinatura)
O dia como peça de piso. Botão quadrado, cantos de 2px, desenho SVG com os pigmentos de quem tem compromisso e o número condensado (700, 13px) no miolo. Duas variantes: sobre a casca (fundo Verde-garrafa claro, miolo verde-garrafa, número em tinta da casca) e sobre o chão (fundo placa, contorno interno de 1px em rejunte, miolo cor de chão). Hoje: contorno interno de 2px (verde-garrafa no chão, tinta da casca a 60% na casca). Selecionado: contorno de 2,5px em tinta. Dias passados a 65% de opacidade; fora do mês a 40%. Pressionado: escala 0.95.

### Selo
Quem é, em uma peça. Quadrado de 28px (24 no editor), cantos de 4px, inicial condensada 800 a 45% do tamanho: branco sobre ardósia ou terracota; para os dois, losango vazado com losango cheio em grafite sobre ocre. Sempre com o nome em texto acessível.

### Cartão de evento
Placa, borda de 1px em rejunte, cantos de 10px, padding 12px, grade de três colunas (hora 56px, conteúdo, selo). Alterado pela outra pessoa e não visto: fundo e borda no pigmento suave e cheio de quem alterou, linha "Ana adicionou" no mesmo pigmento; ao ficar 2,5s visível, volta à placa em 700ms. Só neste aparelho: borda tracejada e aviso com nuvem cortada. Pressionado: brilho 95%.

### Botões
- **Principal** (ação): fundo verde-garrafa, texto tinta da casca, 700 16px, 48px de altura, cantos de 10px; pressionado com brilho 110%.
- **Principal na casca**: invertido, fundo tinta da casca e texto verde-garrafa, 56px. Secundário na casca: borda de 2px em tinta da casca a 40%.
- **Fantasma**: texto em `--ativo`, 700 14px, 44px de altura, pílula; pressionado ganha fundo placa.
- **Perigo**: fundo erro, texto branco, 44px, cantos de 8px; o botão de apagar no rodapé do editor é ícone em erro sobre borda de rejunte.
- Desabilitado: opacidade 40–50%.

### Botão + central
Quadrado de 58px, cantos de 14px, verde-garrafa com + de 30px, saltando 24px acima da barra; a única peça com sombra. Pressionado: escala 0.92.

### Campos
Placa, borda de 1px em rejunte, 48px de altura, cantos de 10px, texto 16px. Foco: borda muda para a cor de ação, sem anel extra. Sobre a casca: fundo Verde-garrafa claro sem borda, 56px, foco com contorno de 2px em tinta da casca. Rótulo acima em Label.

### Escolha de dono
Três peças de 72px de altura lado a lado, cada uma com selo e nome. Escolhida: borda grafite e fundo placa, nome em negrito. Não escolhida: borda rejunte, fundo transparente.

### Barra inferior
Placa com borda superior em rejunte, cinco colunas (quatro abas e o + central). Aba: ícone de traço de 23px e rótulo de 11px negrito, 56px de altura. Ativa: cor `--ativo` e traço 2.4; inativa: Grafite 2 e traço 1.9.

### Folha
Diálogo nativo que sobe de baixo: fundo chão, cantos superiores de 14px, até 92% da altura; cabeçalho com título de 17px e fechar de 44px; rodapé fixo com borda de rejunte. Entra e sai deslizando em 320ms com `--ease-saida`.

### Lista de compras
Linhas de no mínimo 56px separadas por rejunte; caixa de marcar de 28px com borda de 2px e cantos de 5px, cheia de verde-garrafa com visto quando marcada; item marcado fica riscado em Grafite 2. Toque vibra 8ms.

### Sinal de sincronia
Pílula Verde-garrafa claro na casca, 12px semibold com nuvem cortada, só quando está sem internet ou há alterações para enviar. Sincronizando: só o ícone girando, a 70%.

## Do's and Don'ts

### Do:
- **Do** usar ardósia (#3e6a8a), terracota (#b5462f) e ocre (#d9a441) somente para pessoa 1, pessoa 2 e os dois, sempre junto de inicial, losango ou posição no ladrilho.
- **Do** abrir toda tela com a casca verde-garrafa (#1f4d3f) e deixar o corpo em chão (#e9e6e0) e placa (#f6f4ef).
- **Do** usar a largura condensada (78%) de Archivo para números: dia, hora, ladrilho, selo, código.
- **Do** separar ladrilhos com 2px de rejunte e cantos de 2px.
- **Do** contornar placas com 1px de rejunte (#d6d2c9) em vez de sombra.
- **Do** usar borda tracejada para o que ainda está pendente ou vazio.
- **Do** manter alvos de toque com 44px ou mais e ações principais na metade de baixo.
- **Do** animar com `cubic-bezier(0.16, 1, 0.3, 1)`: 150–200ms para estado, 320ms para folhas, 700ms para o apagar de uma novidade.

### Don't:
- **Don't** pôr sombra em cartões, campos, ladrilhos ou barras; a sombra é exclusiva do botão + central e do pino do interruptor.
- **Don't** usar vidro, `backdrop-filter`, gradientes ou brilho.
- **Don't** usar pigmento de pessoa para estado, categoria ou ênfase genérica.
- **Don't** marcar dias com pontinhos coloridos numa grade branca; o desenho do ladrilho é a marca.
- **Don't** introduzir uma segunda família tipográfica.
- **Don't** pôr rótulos em caixa alta ou com espaçamento largo acima de títulos; espaçamento largo é só para códigos a serem lidos em voz alta.
- **Don't** usar cantos acima de 14px em peças; pílula só para botões fantasma, sinal de sincronia e trilho do interruptor.

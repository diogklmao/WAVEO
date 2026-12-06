---
name: liquid-glass-premium
description: Desenhar ou rever navegação flutuante, controlos e painéis translúcidos sobre fotografias e mapas do WAVEO. Aplicar profundidade, refração periférica e movimento seletivos, com alternativas sólidas, contraste mensurável e leitura imediata da previsão.
---

# Liquid Glass no WAVEO

Começa por identificar a decisão de quem surfa. Na ficha de uma praia, a altura da onda, o vento, a maré, a hora e a confiança da previsão devem continuar legíveis num relance. O vidro serve para distinguir um controlo que flutua sobre a cena. Se a transparência não ajudar a perceber essa relação, usa uma superfície sólida.

## Escolher a superfície

| Situação | Tratamento |
| --- | --- |
| Navegação sobre a costa ou sobre uma fotografia | Uma única camada flutuante. Em `src/components/layout/MobileNav.tsx`, conservar os nomes, o estado atual, o espaço de conteúdo e o inset inferior do dispositivo. |
| Controlo sobre o mapa | Restringir o material à área do controlo em `src/components/map/SpotMapPanel.tsx` ou `SpotMap.tsx`. Durante o pan e o zoom, observar se continuam visíveis os marcadores, os nomes das praias e a atribuição cartográfica. |
| Painel sobre uma fotografia real | Escolher a área menos ruidosa no recorte efetivo de cada breakpoint. Sobre espuma branca ou contraluz, aumentar a tinta de suporte do painel até os rótulos ficarem legíveis. |
| Previsão horária, eixos, valores, Surf Score e avisos | Preferir um fundo estável. Manter a relação entre número, unidade e período. Dar visibilidade própria aos estados parcial, desatualizado, indisponível e demonstração. |

## Construir o material

1. Começar por `src/components/ui/Surface.tsx` e pelas classes e tokens de `src/app/globals.css`. Inspecionar também os estilos inline da navegação. Limitar a variante à superfície escolhida para que um ajuste no mapa não mude todos os cartões.
2. Desenhar primeiro o fundo sólido, o texto, o contorno e o foco. Definir separadamente tinta, texto, bordo, realce e sombra para os fundos claros e escuros. As famílias `abyss`, `mist`, `tide` e `signal` já têm papéis no projeto. Conferir os valores reais dos tokens. Um nome como `abyss` não garante que o tom seja escuro.
3. Sobre a base, aplicar uma tinta semitransparente e experimentar um único desfoque moderado do fundo. Aumentar primeiro a cobertura da tinta quando falta contraste. Aplicar o filtro apenas à superfície que o pede. O texto e os ícones devem permanecer nítidos.
4. Sugerir a espessura com um pequeno realce interior na aresta voltada à luz, uma sombra de contacto curta e uma sombra ambiente mais difusa. O mapa e a fotografia devem fornecer a variação cromática. Evitar brilhos permanentes, arco-íris, reflexos animados e gradientes decorativos sobre a área de leitura.
5. Se o pedido justificar refração real, limitá-la a uma faixa fina no perímetro de um controlo isolado. Mascarar o centro, manter a camada decorativa fora da interação com `pointer-events: none` e verificar o resultado em Safari, Chromium e Firefox. Se houver distorção dos dados, duplicação de rótulos ou custo visível durante o scroll, manter apenas o bordo iluminado. O desfoque por si só não refrata uma imagem.

## Movimento e adaptação

- Ligar a microinteração à ação. Ao selecionar uma praia, o indicador pode deslocar-se para o novo alvo enquanto o nome e o estado atualizam imediatamente. Uma transição interrompida deve partir da posição visível. Preferir CSS, `transform` e `opacity`; evitar animar o raio de blur, a sombra ou toda a área do mapa.
- Em `prefers-reduced-motion: reduce`, retirar deslocações, molas e paralaxe. Preservar a mudança de estado por texto, contorno ou preenchimento. Manter um foco visível para teclado e uma alternativa a qualquer gesto ou hover.
- Em ecrãs estreitos e em paisagem, verificar a barra inferior, a área segura, o último elemento focável e os popups do mapa. Um controlo flutuante deve deixar espaço para operar a cena por baixo dele.
- Preparar as duas combinações de material e texto, respeitando o tema que o produto efetivamente disponibiliza. Testar também com fotografia clara sobre tema escuro e fotografia escura sobre tema claro. Um painel escuro localizado não equivale a um modo escuro global.

## Fallback e validação

Usar a superfície sólida como base e `@supports` para a melhoria com `backdrop-filter`. Rever as regras de movimento reduzido, transparência reduzida e falta de suporte já presentes em `globals.css`. Confirmar a precedência na cascata e nos estilos inline através do estilo calculado. Em `forced-colors`, manter contorno e foco com cores de sistema. Para um dispositivo com composição lenta, servir a versão sólida ou simplificar o controlo a uma camada. Medir com scroll e pan reais antes de escolher o efeito.

Verificar os contrastes no fundo composto mais desfavorável. Usar pelo menos 4,5:1 para texto normal, 3:1 para texto grande e 3:1 para contornos e indicadores necessários à identificação de controlos. Atribuir rótulos aos estados que usam cor. No teste final, tentar escolher uma praia, ler a próxima maré e reconhecer um aviso de dados desatualizados com zoom de texto, teclado, movimento reduzido e blur desligado. Registar o fundo ou estado que falhou e a alteração que resolveu a leitura.

Referências de desenho e contraste. [Materiais nas Human Interface Guidelines da Apple](https://developer.apple.com/design/human-interface-guidelines/materials) · [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

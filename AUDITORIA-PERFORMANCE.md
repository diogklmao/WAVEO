# Auditoria de performance do WAVEO

6 de dezembro de 2026 · Next.js 15.5.29 · React 19.3.0 · Node 24.15.0 · Windows · Intel Celeron N4100, 4 processadores lógicos, 8 GB de RAM.

## Medições locais

| Operação | Antes | Depois |
| --- | ---: | ---: |
| Resposta completa de `/sobre` com o servidor quente | 30 ms | 28 ms |
| Resposta completa de `/?spot=espinho` com o servidor quente | 191 ms | 273 ms |
| Primeiro byte de `/?spot=espinho` com o servidor quente | 130 ms | 163 ms |
| HTML de Espinho, descomprimido | 349,6 KiB | 301,6 KiB |
| Clique/toque → seleção apresentada, desktop, primeira volta | 438 ms | 468 ms |
| Clique/toque → seleção apresentada, desktop, segunda volta | 411 ms | 196 ms |
| Clique/toque → seleção apresentada, mobile, primeira volta | 334 ms | 377 ms |
| Clique/toque → seleção apresentada, mobile, segunda volta | 349 ms | 134 ms |
| Lighthouse mobile, desempenho | 30 /100 | 52 /100 |
| LCP | 4,76 s | 3,67 s |
| Tempo total de bloqueio (TBT) | 4399 ms | 7369 ms |
| CLS | 0,320  | 0,000  |
| Primeiro GET de produção, processo novo, `/sobre` | 685 ms | 1320 ms |
| Primeiro GET de produção, processo novo, `/?spot=matosinhos` | 1633 ms | 1222 ms |
| Dev, primeiro GET de `/sobre` | 37802 ms | 34470 ms |
| Dev, primeiro GET de `/?spot=matosinhos` | 45590 ms | 24180 ms |
| Dev, repetição de `/?spot=espinho` | 8869 ms | 2876 ms |
| Compilação inicial de `/` em desenvolvimento | 24,5 s | 5,2 s |
| Compilação inicial de `/sobre` em desenvolvimento | 17,8 s | 21,4 s |
| JavaScript inicial de `/` reportado pelo build | 121 kB | 118 kB |
| Preparação do painel com o pacote público em memória | 29,3 ms | 9,9 ms |

Os GET incluem a leitura completa do corpo. Para os GET quentes fizemos sete repetições por rota e versão e usamos a mediana. Para o primeiro acesso, reiniciámos o processo sem previsão em memória. O tempo inclui o fornecedor mais lento, a preparação da previsão e a resposta do Next. A cache de DNS e a dos próprios fornecedores podem já estar quentes.

Em Chrome local medimos do evento de clique até ao primeiro frame com a praia pretendida marcada como atual. Cada volta percorre seis praias, sem recarregar o documento. A primeira chega a URLs ainda por visitar. A segunda reutiliza o histórico recente do router. O mobile usa um viewport de 390 px e toque emulado. O desktop tem 1440 px. O tempo até os píxeis chegarem ao painel físico pode ser superior ao registado por `requestAnimationFrame`.

Lighthouse foi executado em produção, no perfil móvel simulado, com o processo do servidor quente e um perfil limpo do Chrome. A tabela usa a mediana de três execuções por versão para cada métrica. O TBT mede bloqueio da thread principal. O INP de campo requer interações de utilizadores reais. As medições de desenvolvimento foram recolhidas durante a implementação, com compilação a frio de rotas e outras tarefas a disputar recursos da máquina. São indicativas. A mediana do trabalho de preparação da previsão usa 30 chamadas, um instante fixo e séries reais com sete dias.

## Diagnóstico e alterações

- **Navegação e servidor.** `?spot=` já usava o App Router. A página pedia resumos completos para as seis praias, incluindo seis tabelas diárias quando a faixa apenas precisava das pontuações. O painel obtém agora os campos usados pela faixa e pela comparação. Na rota canónica evita também procurar janelas para os outros spots. Um URL que identifica uma praia válida já pode começar a previsão sem esperar pela preferência do perfil. Os links antecipam a praia com hover ou foco. A seleção pendente dá feedback no próprio nome. Uma variante que atrasava a antecipação e desativava o prefetch padrão foi descartada após piorar as revisitas.
- **Fornecedores e expiração.** Mar, meteorologia e maré já eram três consultas multiponto paralelas para as seis praias. O limite temporal passou a abranger as repetições e alternativas de variáveis de cada ciclo. Os estados de indisponibilidade, origem e demonstração continuam identificados. Na amostra de diagnóstico, os três pedidos de referência demoraram 2268, 576 e 516 ms. Noutra recolha demoraram 1705, 826 e 632 ms. A variação da rede e do serviço afeta o primeiro acesso.
- **Cache pública.** Um pacote guarda os seis spots e as séries pontuadas. O TTL continua configurável, com 15 minutos por omissão. O timestamp corresponde à obtenção dos dados. Na janela de tolerância de seis horas após a expiração, a resposta identifica os dados desatualizados e dispara uma renovação partilhada. Durante uma falha, os pedidos de renovação ficam espaçados até 30 segundos. A cache vive por processo. Instâncias distintas podem contactar os fornecedores em paralelo. A CDN só pode reutilizar o JSON enquanto houver TTL útil e antes da mudança de hora. Respostas expiradas usam `no-store`.
- **Gráficos.** O servidor envia um eixo temporal comum e colunas numéricas. Mantém valores ausentes, precisão, direções e extremos. O gráfico interativo é preparado perto do viewport, com espaço reservado. Os percursos SVG são reutilizados durante as leituras por cursor ou teclado. O mapa já carregava MapLibre por importação dinâmica na sua própria rota.
- **Autenticação e favoritos.** A sessão verificada e a leitura do perfil são reutilizadas dentro do mesmo pedido React. Vários botões de favoritos podem partilhar a mesma leitura em curso no browser da sessão. As alterações continuam sujeitas à autenticação e às políticas da base de dados. O ambiente local só permitiu validar o percurso de convidado.
- **Imagens, fontes e efeitos.** O cabeçalho serve recortes WebP da fotografia existente da Ericeira, com aproximadamente 26 e 30 kB. O original tem 89 kB. O boletim antecipa a ilustração da capa e o layout antecipa os dois tipos de letra locais críticos. O espaço do estado de carregamento mantém o rodapé abaixo do primeiro ecrã. O material translúcido e as transições de transformação da navbar mantêm os fallbacks existentes para movimento/transparência reduzidos.
- **Desenvolvimento.** `npm run dev` usa Turbopack. `npm run dev:webpack` permite reproduzir o comportamento anterior. Tailwind procura classes dentro de `src`. O build limita os workers estáticos a dois. As fontes WOFF2 ficam fora do middleware de sessão. O build de produção continua no compilador suportado pelo projeto.

A revisão usou a skill local de Liquid Glass e a documentação da skill oficial de React da Vercel para a serialização e os pedidos em paralelo. As ferramentas de medição ficaram fora das dependências da aplicação. [Vercel React Best Practices](https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices)

## Validação funcional

- Passaram ESLint, TypeScript, o build de produção e 138 testes em 11 ficheiros. O novo teste mantém os fornecedores pendentes, abre duas praias, verifica que só se executa uma renovação e confirma a substituição da previsão expirada quando os dados chegam.
- Em produção local, nas seis praias, as 168 observações horárias, a pontuação, a melhor janela e os resumos diários da API coincidiram entre as versões. Os três fornecedores devolveram dados reais neste ensaio.
- Em Chrome a 1440 e 390 px foram testados os seis spots, voltar/avançar, as quatro variáveis do gráfico e a leitura pelo teclado, a seleção de praia na lista do mapa, as páginas de praias e favoritos e o percurso de convidado para a conta. O teste de favoritos confirmou adicionar, regressar e remover. Sem erros JavaScript observados no percurso de navegação.
- O primeiro frame com alteração de cor ao pressionar um spot demorou 18,2 a 29,2 ms em três amostras desktop. Durante a transição da navbar, o intervalo mediano entre callbacks de animação foi 16,7 ms nos dois viewports. Este ensaio não mede apresentação física do frame, consumo de GPU ou autonomia num telemóvel. Também foi verificada a preferência de movimento reduzido.
- No router, a segunda volta às praias acelerou. Na primeira volta, as medianas aumentaram 30 ms em desktop e 43 ms em mobile. O GET completo de Espinho com o servidor quente passou de 191 para 273 ms, apesar da redução do HTML e do tempo de preparação dos dados. A compilação fria de `/sobre` e o arranque da primeira página continuam caros neste portátil. Estes percursos devem ser acompanhados separadamente das revisitas.

O LCP mediano de 3,67 s ficou acima do objetivo de 2,5 s. O tempo total de bloqueio subiu de 4,40 para 7,37 s. Os relatórios registam trabalho elevado de layout e tarefas longas sem atribuição a uma função específica. Estes ensaios não permitem atribuir a regressão a um único componente nem certificar o objetivo de INP. O CLS mediano ficou dentro do objetivo e as revisitas cumpriram os 500 ms nas duas larguras.

## Ficheiros da intervenção

- `src/app/(shell)/conta/page.tsx`
- `src/app/(shell)/page.tsx`
- `src/app/api/forecast/route.ts`
- `src/app/field-guide.css`
- `src/app/globals.css`
- `src/app/layout.tsx`
- `src/app/spots/[slug]/page.tsx`
- `src/app/sunset.css`
- `src/components/charts/AreaChart.tsx`
- `src/components/charts/chart-utils.ts`
- `src/components/charts/DeferredChart.tsx`
- `src/components/charts/MarineCharts.tsx`
- `src/components/dashboard/SpotDashboard.tsx`
- `src/components/dashboard/SpotHero.tsx`
- `src/components/layout/SpotTabs.tsx`
- `src/hooks/useFavourites.ts`
- `src/lib/cache.ts`
- `src/lib/diagnostics.ts`
- `src/lib/forecast.ts`
- `src/lib/providers/http.ts`
- `src/lib/supabase/favourites-server.ts`
- `src/lib/supabase/session.ts`
- `src/middleware.ts`
- `public/img/ericeira-header-mobile.webp`
- `public/img/ericeira-header.webp`
- `tests/forecast-cache.test.ts`
- `next.config.ts`
- `package.json`

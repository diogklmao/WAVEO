# WAVEO

Previsão de ondas e condições de surf para Portugal.

A WAVEO responde a três perguntas concretas:

1. **Vale a pena ir agora?**
2. **Qual das praias próximas está melhor?**
3. **Qual é a melhor janela para surfar nas próximas horas?**

Não é um painel meteorológico genérico. É um produto de previsão de surf: cada
número apresentado existe para ajudar a decidir se se entra na água, onde e
quando — e cada número diz de onde veio.

A aplicação está integralmente em **português de Portugal (pt-PT)**, incluindo
formatação de números (vírgula decimal), unidades e horas locais.

---

## Índice

- [Requisitos](#requisitos)
- [Instalação e arranque](#instalação-e-arranque)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Ecrãs disponíveis](#ecrãs-disponíveis)
- [Contas (opcional)](#contas-opcional)
- [Como funciona o Surf Score](#como-funciona-o-surf-score)
- [Fornecedores de dados](#fornecedores-de-dados)
- [Arquitetura do projeto](#arquitetura-do-projeto)
- [Endpoints internos](#endpoints-internos)
- [Dados de demonstração](#dados-de-demonstração)
- [Testes e verificação](#testes-e-verificação)
- [Limitações conhecidas](#limitações-conhecidas)
- [Segredos e chaves de API](#segredos-e-chaves-de-api)

---

## Requisitos

- **Node.js 24**. Também são compatíveis a série 22 a partir de 22.13 e as versões 26 ou superiores.
- **npm** (os comandos abaixo assumem npm; pnpm ou yarn funcionam igualmente)
- Acesso à Internet: a aplicação consulta APIs públicas em tempo real

Os fornecedores meteorológicos não exigem chave de API; o fundo de mapa exige
uma chave gratuita da CARTO (pedida em [carto.com/basemaps/apikey](https://carto.com/basemaps/apikey)).
Ver [Segredos e chaves de API](#segredos-e-chaves-de-api).

---

## Instalação e arranque

```bash
# 1. Instalar dependências
npm install

# 2. Criar o ficheiro de ambiente local
#    (o .env.example não contém segredos; pode ser copiado tal como está)
cp .env.example .env.local        # Windows: copy .env.example .env.local

# 3. Arrancar em desenvolvimento
npm run dev
```

A aplicação fica disponível em <http://localhost:3000>.

O passo 2 é opcional — todos os valores têm um padrão razoável no código — mas
recomendado, porque é onde se ajusta a cache, o tempo limite dos pedidos e a
ativação dos dados de demonstração.

### Outros comandos

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento, com recarregamento a quente |
| `npm run build` | Compilação de produção |
| `npm start` | Corre a compilação de produção (requer `npm run build` antes) |
| `npm run lint` | ESLint sobre todo o projeto |
| `npm run typecheck` | Verificação de tipos com TypeScript, sem emitir ficheiros |
| `npm test` | Corre a bateria de testes uma vez |
| `npm run test:watch` | Testes em modo vigilância |

---

## Variáveis de ambiente

Copie `.env.example` para `.env.local` e ajuste se precisar. **Nenhum destes
valores é obrigatório** para arrancar.

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `OPEN_METEO_MARINE_BASE_URL` | `https://marine-api.open-meteo.com/v1/marine` | Endpoint da API Marine do Open-Meteo (ondas, swell, temperatura da água, nível do mar) |
| `OPEN_METEO_WEATHER_BASE_URL` | `https://api.open-meteo.com/v1/forecast` | Endpoint da API Weather do Open-Meteo (vento, rajadas, temperatura do ar, precipitação) |
| `NEXT_PUBLIC_CARTO_BASEMAP_KEY` | (vazio) | Chave gratuita dos tiles da CARTO para o mapa ([pede-se aqui](https://carto.com/basemaps/apikey)). Sem ela, o mapa mostra a marca de água "API KEY REQUIRED" |
| `NEXT_PUBLIC_SUPABASE_URL` | (vazio) | URL do projeto Supabase. Sem as duas variáveis Supabase, a app corre em modo convidado |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | (vazio) | Chave **publicável** do Supabase (Project Settings → Data API). É pública por natureza; o RLS protege os dados |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | URL pública do site, usada nos links de confirmação de conta e de recuperação |
| `WAVEO_CACHE_TTL_SECONDS` | `900` | Tempo de vida da cache das respostas dos fornecedores, em segundos. O Open-Meteo atualiza a cada ~15 minutos |
| `WAVEO_PROVIDER_TIMEOUT_MS` | `8000` | Tempo máximo de espera por cada pedido a um fornecedor |
| `WAVEO_FORECAST_DAYS` | `7` | Número de dias de previsão a pedir (1 a 16) |
| `WAVEO_ENABLE_DEMO_DATA` | `true` | Ativa os dados de demonstração quando **todos** os fornecedores falham. Ver [Dados de demonstração](#dados-de-demonstração) |

> **Nunca** coloque uma chave de API numa variável com o prefixo `NEXT_PUBLIC_`.
> Esse prefixo embute o valor no código enviado ao browser. Os fornecedores
> meteorológicos não exigem chave; se adicionar um que exija, use-a apenas no
> servidor. As duas exceções são `NEXT_PUBLIC_CARTO_BASEMAP_KEY` (os tiles são
> pedidos pelo browser) e a chave *publicável* do Supabase, que é feita para
> ser pública e não dá acesso a nada além do que o RLS permitir (ver
> [Segredos e chaves de API](#segredos-e-chaves-de-api)).

---

## Ecrãs disponíveis

| Rota | Ecrã |
| --- | --- |
| `/` | Painel inicial: spot atual, pontuação, melhor janela, condições hora a hora, gráficos e comparação com as outras praias |
| `/spots` | Todas as praias acompanhadas, ordenadas pela melhor pontuação agora. Aceita `?buscar=<texto>` para filtrar por nome, concelho ou região (é para onde aponta a pesquisa do cabeçalho) |
| `/spots/<slug>` | Previsão individual de uma praia (URL canónico) |
| `/mapa` | Mapa interativo com as praias, coloridas pelo escalão de condição |
| `/favoritos` | Praias marcadas como favoritas — no browser sem conta, na conta com sessão |
| `/entrar` | Entrada com email/palavra-passe ou Google |
| `/registar` | Criação de conta (com email de confirmação) |
| `/recuperar` | Pedido de link de recuperação de palavra-passe |
| `/conta` | Perfil, fotografia, praia predefinida, contagem de favoritos e saída — **única rota que exige sessão** |
| `/conta/repor` | Definição de nova palavra-passe, aberta a partir do email de recuperação |
| `/sobre` | Metodologia, fornecedores, licenças e limitações conhecidas |

O painel inicial aceita `?spot=<slug>` para escolher a praia. Um slug
desconhecido não provoca erro: recua para a praia predefinida (Matosinhos) ou,
se houver sessão e uma praia preferida no perfil, para essa. Já `/spots/<slug>`
com um slug desconhecido devolve 404 — é o URL canónico.

Em ecrãs pequenos (< 1024 px) a barra lateral dá lugar a uma barra de
navegação inferior fixa com as mesmas rotas; o conteúdo tem respiro reservado
para a barra não tapar o rodapé.

### Praias acompanhadas

| Praia | Região | Slug |
| --- | --- | --- |
| Matosinhos | Área Metropolitana do Porto | `matosinhos` |
| Leça da Palmeira | Área Metropolitana do Porto | `leca-da-palmeira` |
| Bico do Cabedelo (Canidelo, Vila Nova de Gaia) | Área Metropolitana do Porto | `bico-do-cabedelo` |
| Espinho | Área Metropolitana do Porto | `espinho` |
| Supertubos (Peniche) | Oeste | `peniche` |
| Ribeira d’Ilhas (Ericeira) | Grande Lisboa | `ericeira` |
| São João da Caparica (Costa da Caparica) | Área Metropolitana de Lisboa | `costa-da-caparica` |

Cada praia tem as suas próprias características em dados estruturados — em
`src/lib/spots.ts` — que alimentam diretamente o motor de pontuação: orientação
da praia, tipo de fundo, faixa de altura navegável e faixa preferida, período
ideal, janela de swell, tolerância ao vento e sensibilidade à maré.

Os marcadores de Supertubos, Ribeira d’Ilhas e São João da Caparica seguem as referências da Bandeira Azul. O vento é pedido para a praia. Para ondas e maré, os pontos oceânicos pedidos têm profundidades médias aproximadas de 16, 26 e 10 metros, respetivamente, no modelo batimétrico EMODnet. O fornecedor seleciona a célula marítima da sua grelha. [Supertubos](https://bandeiraazul.abaae.pt/local-galardoado/medao-supertubos/) · [Ribeira d’Ilhas](https://bandeiraazul.abaae.pt/local-galardoado/ribeira-de-ilhas/) · [São João da Caparica](https://bandeiraazul.abaae.pt/plataforma/index.php?id=325&p=beaches&s=beach) · [Batimetria EMODnet](https://emodnet.ec.europa.eu/en/bathymetry)

A melhor janela e a melhor hora diária de surf usam intervalos completos de luz diurna e reservam uma hora de luz após o fim da sessão em todas as praias. Esta margem é um critério editorial do WAVEO. O pico diário de qualidade e as previsões horárias continuam a incluir a noite.

#### Bico do Cabedelo, Gaia

O marcador (41.139818, −8.666843) assinala o areal em Canidelo. A posição publicada para a praia fica a cerca de 33 m. Ondulação e nível do mar são pedidos a 41.1400, −8.7000, cerca de 2,8 km para oeste, com seleção de célula marítima. A batimetria média nesse ponto é de cerca de −18 m. Em 11 de dezembro de 2026 a API Marine devolveu a célula 41.1250, −8.7083. O vento é pedido para a praia. [Localização da praia](https://www.beachatlas.com/pt/cabedelo-douro) · [Batimetria EMODnet](https://rest.emodnet-bathymetry.eu/depth_sample?geom=POINT%28-8.7000%2041.1400%29)

A orientação de 270° representa a frente oceânica da restinga. A janela SO–O–NO, o vento de leste e a preferência por meia-maré seguem o guia local. As alturas de 1,1–2,0 m, o período de 9–14 s e os restantes limiares da curva são hipóteses editoriais provisórias. As séries ao largo não resolvem a rebentação sobre o banco, o caudal fluvial ou a corrente na barra. A reserva restringe o desporto no seu perímetro e o molhe sul tem acesso interdito. [Guia de ondulação e vento](https://peelwatch.com/pt/spot/cabedelo-douro) · [Reserva Natural Local](https://parquebiologico.pt/rnled/onde-o-rio-acaba-e-o-mar-comeca/) · [Regulamento, art. 6.º](https://diariodarepublica.pt/dr/detalhe/regulamento/415-2018-115669105) · [Edital da Capitania](https://diariodarepublica.pt/dr/detalhe/edital/185-2019-118540892)

As janelas de surf e a melhor hora diária do Cabedelo exigem luz diurna até uma hora após o fim do intervalo, de acordo com o edital da Capitania. Na falta do indicador horário de luz, o WAVEO omite a recomendação. A previsão do mar continua a abranger a noite.

Comparação pontual em **11 de dezembro de 2026 às 12h00 de Lisboa (UTC)**, com previsões publicadas para o mesmo instante.

| Fonte | Altura | Direção | Período de onda | Vento |
| --- | ---: | --- | ---: | --- |
| WAVEO / Open-Meteo | 1,40 m | ONO (293°) | 10,95 s | 5,7 km/h de NE |
| IPMA, Cabedelo, Gaia | 1,4 m de mar total | NO | 7,7 s (pico 12,3 s) | 6,2 nós de NE (11,5 km/h) |
| Beachcam, Cabedelo do Douro | 1,5 m | NO | 7,7 s | 9,7 km/h de NE |

As alturas diferiram até 0,1 m nesta amostra. O IPMA usa SWAN/ALADIN e indica um ponto mais costeiro (41.1400, −8.6750, profundidade de 7 m). A Beachcam não identifica a célula nem a definição do período na tabela consultada. O nível do mar do WAVEO foi −0,78 m relativamente ao nível médio, e a Beachcam indicava marés indisponíveis. Esta comparação entre modelos não calibra o Surf Score nem mede a onda a rebentar. [IPMA](https://www.ipma.pt/pt/maritima/costeira/index.jsp?idLocal=263&selLocal=263) · [Beachcam](https://back-office.beachcam.pt/praias/praia-do-cabedelo-do-douro/)

---

## Contas (opcional)

A WAVEO funciona sem conta. O painel, a pesquisa, as previsões, o mapa, a
comparação e os favoritos estão abertos a convidados; só `/conta` exige sessão.
Quem entra ganha favoritos sincronizados entre dispositivos, perfil e uma praia
predefinida.

### Fluxos implementados

| Fluxo | Implementação |
| --- | --- |
| Criar conta | Server Action `signUp` com email de confirmação; o perfil é criado por trigger |
| Entrar com email | `signInWithPassword`, com erros traduzidos e sem revelar se o email existe |
| Entrar com Google | `signInWithOAuth` → Google → `/auth/confirm` troca o código PKCE por sessão |
| Confirmar email | `/auth/confirm` (troca de código) → `/conta`, com `next` validado como caminho interno |
| Recuperar palavra-passe | `resetPasswordForEmail` → `/conta/repor`; a resposta é a mesma exista ou não conta |
| Perfil | Nome, fotografia e praia predefinida, guardados em `profiles` |
| Favoritos | `favourites` no Supabase com sessão; `localStorage` sem sessão |
| Sair | Server Action `signOut`, que termina a sessão nos cookies |
| Sessão | Middleware refresca o token; a identidade é confirmada com `getUser()` no servidor |

### Base de dados e RLS

Migrações em `supabase/migrations/`, por esta ordem:

1. `0001_auth_favourites.sql` — `profiles` e `favourites`, trigger de perfil
   automático no registo, RLS ativo nas duas tabelas.
2. `0002_profile_avatar.sql` — `profiles.avatar_url`, bucket público `avatars`
   (1 MB, JPEG/PNG/WebP) e trigger que aproveita nome e fotografia do Google.

Políticas implementadas:

| Tabela | SELECT | INSERT | UPDATE | DELETE |
| --- | --- | --- | --- | --- |
| `profiles` | `auth.uid() = id` | trigger (sem política de cliente) | `auth.uid() = id` | sem política |
| `favourites` | `auth.uid() = user_id` | `auth.uid() = user_id` | sem política (um favorito não se edita) | `auth.uid() = user_id` |
| `storage.objects` (bucket `avatars`) | leitura pública do bucket | apenas a pasta `<uid>/` | apenas a pasta `<uid>/` | apenas a pasta `<uid>/` |

Os testes de permissão estão em `supabase/tests/rls.test.sql`: correm numa
transação com dois utilizadores e o papel `anon`, verificando SELECT, INSERT,
UPDATE e DELETE, o isolamento entre utilizadores e a chave que impede
favoritos duplicados. Terminam em `ROLLBACK`, sem deixar dados de teste.

### Favoritos sem perdas

Ao entrar, o `FavouritesSyncRunner` une os favoritos do `localStorage` aos da
conta. **Só apaga o lado local depois de o servidor confirmar a gravação**; se
falhar, nada é apagado e a interface mostra um aviso com "Tentar de novo". A
união é idempotente (chave primária `(user_id, spot_slug)`) e ignora slugs de
praias que já não existem. Favoritos adicionados noutro separador durante a
sincronização ficam disponíveis para a próxima migração.

### Configuração externa necessária

O código está implementado, mas **estes passos dependem de credenciais que não
existem neste ambiente** — foi tudo deixado documentado em `.env.example`:

1. Criar um projeto Supabase e correr as duas migrações no SQL Editor.
2. Copiar `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   para `.env.local` (e `NEXT_PUBLIC_SITE_URL` em produção).
3. Em Authentication → URL Configuration: definir o Site URL e acrescentar
   `http://localhost:3000/**` aos Redirect URLs.
4. Opcional: ativar o fornecedor Google (Client ID/secret da Google Cloud
   Console, com redirect URI
   `https://<project-ref>.supabase.co/auth/v1/callback`). Sem este passo, o
   botão do Google responde que o acesso ainda não está ativado; email e
   palavra-passe continuam a funcionar.

Sem as variáveis, as páginas de conta mostram um estado "contas ainda não
ativadas" e o site continua inteiramente utilizável como convidado.

---

## Como funciona o Surf Score

O Surf Score é **original, explícito e configurável**. Não é uma medida
científica e não foi validado contra resultados observados — todos os pesos e
limiares são pontos de partida razoáveis, deliberadamente reunidos num único
ficheiro para poderem ser discutidos e ajustados.

Todo o motor vive em `src/lib/surf/`. A página `/sobre` **lê estes valores
diretamente do código**, pelo que a documentação mostrada ao utilizador não
pode divergir do que o motor realmente faz.

### Os cinco fatores

Cada fator é uma curva definida por pontos (`valor observado → pontuação de 0 a
10`), construída a partir das características da praia em causa. Uma mesma
ondulação não produz a mesma pontuação em todas as praias.

| Fator | Peso base | O que mede |
| --- | --- | --- |
| Altura de onda | 30 | Altura significativa face à faixa navegável e à faixa preferida daquela praia |
| Período | 18 | Período do swell face ao período ideal do spot; períodos longos demais passam a fechar os bancos |
| Direção da ondulação | 16 | Distância angular ao centro da janela de swell da praia |
| Vento | 24 | Velocidade (60 %) e direção (40 %) face à orientação da praia — terral alisa, marítimo desorganiza — mais penalização por rajadas |
| Maré | 12 × importância | Nível normalizado e estágio (subida/descida/estagnada) face ao que cada praia costuma pedir |

O peso da maré é multiplicado pela `importance` definida em cada praia, pelo que
os 12 pontos só se aplicam aos spots mais sensíveis à maré.

### O princípio central: um dado em falta não é uma condição má

Quando um fator não tem dados, ele é **excluído** do cálculo, o seu peso é
redistribuído pelos restantes e a **confiança** desce na proporção do peso
perdido. Nunca entra na média como zero.

É a diferença entre *"não sabemos"* e *"está mau"*. Abaixo de 55 % de peso
disponível, a pontuação é apresentada com um aviso explícito de que deve ser
interpretada com cautela. Quando não há dados nenhuns, o escalão é
**indisponível** — nunca `mau` — e a explicação di-lo por palavras.

Na interface, um valor indisponível aparece sempre como `—`, nunca como `0`.

### Escalões

| Pontuação | Escalão |
| --- | --- |
| 8,5 – 10 | Excelente |
| 7,0 – 8,4 | Bom |
| 5,0 – 6,9 | Razoável |
| 3,0 – 4,9 | Fraco |
| 0 – 2,9 | Mau |
| sem dados | Indisponível |

### Melhor janela para surfar

A melhor janela é o troço **contínuo** de horas com pontuação igual ou superior
a 6,5, com pelo menos 2 horas de duração, dentro de um horizonte de 72 horas
(24 horas para a "próxima janela" do painel). Se o troço for mais longo do que
8 horas, é reportado o melhor troço de 8 horas. Interrupções e horas sem dados
quebram a janela — nunca são tratadas como favoráveis nem colmatadas.

Quando nenhuma hora atinge o mínimo, a função devolve `null` e a interface diz
que não há janela, em vez de apresentar a menos má como recomendação.

---

## Fornecedores de dados

| Papel | Fornecedor | Endpoint | Licença |
| --- | --- | --- | --- |
| Ondas, swell, temperatura da água, nível do mar | Open-Meteo Marine API | `marine-api.open-meteo.com/v1/marine` | CC BY 4.0 |
| Vento, rajadas, temperatura do ar, precipitação, código de tempo | Open-Meteo Weather API | `api.open-meteo.com/v1/forecast` | CC BY 4.0 |
| Mapa de base | CARTO (dados © OpenStreetMap) | tiles de raster, com chave grátis | © OpenStreetMap contributors |

Atribuição: **dados meteorológicos e marinhos por [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)**;
**mapa © [CARTO](https://carto.com/attributions), dados © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors**.

Os fornecedores meteorológicos não exigem chave de API; o fundo de mapa da CARTO
exige uma chave gratuita (até 5 milhões de tiles por mês em uso não comercial).
O nível gratuito do Open-Meteo ronda as 10 000 chamadas por dia; a WAVEO faz, no máximo, **cerca de 3 chamadas
por cada 15 minutos** (ver abaixo), muito abaixo desse limite.

### Esforço de chamadas

- As praias são pedidas **num único pedido por fornecedor**, não um por praia: o
  Open-Meteo aceita listas de coordenadas separadas por vírgulas.
- As respostas são guardadas em cache com um TTL de 15 minutos
  (`WAVEO_CACHE_TTL_SECONDS`), alinhado com a cadência de atualização do
  fornecedor.
- Se um fornecedor falhar, é servida a última resposta em cache (mesmo já
  expirada), com uma nota de desatualização na interface, em vez de um ecrã de
  erro.
- Pedidos idênticos em simultâneo são deduplicados: só um vai à rede.

### Sobre as marés — leia isto

As marés **não** vêm de um modelo astronómico. São derivadas da série de altura
do nível do mar (`sea_level_height_msl`) da API Marine do Open-Meteo, a partir
da qual a WAVEO deteta preia-mares e baixa-mares por extremos locais com
refinamento parabólico, e daí determina o estágio e o nível normalizado.

Consequências a ter em conta:

- A precisão é a do modelo do fornecedor, não a de uma tábua de marés oficial.
- **Não serve para navegação** nem para qualquer uso em que a altura da maré
  tenha de ser exata.
- Se a variável não existir para um ponto, a aplicação apresenta "maré
  indisponível" e o fator é excluído do cálculo — nunca é estimado.

A integração está isolada atrás da interface `TideProvider`
(`src/lib/providers/types.ts`), implementada em
`src/lib/providers/openmeteo-tide.ts`. Trocar para um fornecedor dedicado de
marés significa escrever uma nova implementação dessa interface e devolvê-la a
partir de `getTideProvider()`. Nada mais na aplicação precisa de mudar — nem o
motor de pontuação, nem a interface.

### Robustez das integrações

- Todas as respostas são validadas antes de entrarem no domínio.
- Existem tempos limite por pedido, com repetição e recuo exponencial.
- Se o fornecedor rejeitar um conjunto de variáveis, o pedido é refeito com
  conjuntos progressivamente menores, em vez de falhar — os campos que faltarem
  ficam a `null` e são tratados como ausentes.
- Um campo ausente é sempre `null`. Nunca é preenchido com zero, com o valor da
  hora anterior nem com uma média.

---

## Arquitetura do projeto

```
src/
  middleware.ts            Refresco da sessão Supabase nas páginas
  app/                     Rotas (App Router do Next.js)
    api/forecast/          API interna de previsão
    api/health/            Verificação de saúde, com modo profundo
    spots/[slug]/          Previsão individual (URL canónico)
    sobre/                 Metodologia, gerada a partir da configuração real
    entrar/ registar/      Autenticação (email e Google)
    recuperar/ conta/      Recuperação de palavra-passe e perfil
    auth/confirm/          Troca do código PKCE (email, recuperação, Google)
  components/
    ui/                    Blocos visuais reutilizáveis (superfícies, mostrador, bússola)
    charts/                Gráficos SVG próprios — sem biblioteca de gráficos
    dashboard/             Composição do painel de uma praia
    layout/                Cabeçalho, rodapé, separadores, avisos de estado
    spots/                 Cartões e listas de praias
    map/                   Mapa interativo
    auth/                  Sessão, formulários, avatar e migração de favoritos
  hooks/                   Hooks de cliente (favoritos)
  lib/
    spots.ts               Dados estruturados das praias
    types.ts               Contrato de domínio partilhado
    time.ts                Tempo local de Portugal, sem depender do fuso do ambiente
    geo.ts                 Rumos, distâncias, classificação do vento
    format.ts              Formatação pt-PT de todos os valores
    surf/                  Motor do Surf Score
      config.ts            Todos os pesos, limiares e curvas — num só lugar
      score.ts             Cálculo e explicação da pontuação
      tides.ts             Extremos de maré, estágio e nível normalizado
      windows.ts           Deteção da melhor janela
      evaluate.ts          Avaliação de séries horárias
    providers/             Clientes dos fornecedores, substituíveis
    forecast.ts            Orquestração: pedir, juntar, avaliar, em cache
    cache.ts               Cache com TTL e reaproveitamento de respostas antigas
    supabase/              Clientes browser/servidor, sessão, ações e perfil
tests/                     Testes unitários (Vitest)
supabase/
  migrations/              Esquema, triggers e políticas RLS (0001, 0002)
  tests/rls.test.sql       Testes de permissão por operação (transação + ROLLBACK)
```

Princípios que o código segue:

- **A interface nunca vê formatos de fornecedor.** Cada fornecedor traduz a sua
  resposta para tipos intermédios; substituir um fornecedor não toca no motor
  nem na interface.
- **Domínio separado da apresentação.** O cálculo da pontuação, a deteção de
  marés e a procura de janelas são funções puras, testáveis sem rede.
- **O tempo de Portugal é explícito.** As regras de horário de verão da União
  Europeia (último domingo de março e de outubro, às 01:00 UTC) estão
  implementadas à mão em `time.ts`, em vez de se confiar na análise de datas do
  ambiente. Abrange Portugal continental e a Madeira; **os Açores (UTC−1) não
  estão incluídos no MVP**.
- **Gráficos próprios.** Os gráficos são SVG escritos à mão — sem dependência de
  bibliotecas de gráficos — e medem a largura real disponível em vez de esticar
  um `viewBox`, para continuarem legíveis em ecrãs pequenos.
- **Números reais no servidor.** Os componentes de gráfico que correm no
  servidor produzem séries só com números; apenas o componente de área com
  interação é de cliente.
- **A pontuação é calculada uma vez por pacote de dados.** A série pontuada de
  um spot depende apenas dos dados e das características desse spot, não do
  instante do pedido, pelo que é guardada junto com a previsão. Em cada pedido
  recalcula-se só o que depende de "agora": a explicação da hora atual, a
  melhor janela e os resumos diários.

---

## Endpoints internos

Servem a própria aplicação e podem ser consultados diretamente.

| Endpoint | Descrição |
| --- | --- |
| `GET /api/forecast` | Resumo de todas as praias, ordenado, mais a informação de proveniência |
| `GET /api/forecast?spot=<slug>` | Previsão completa e pontuada de uma praia (404 se o slug for desconhecido) |
| `GET /api/health` | Estado básico da aplicação |
| `GET /api/health?deep=1` | Estado detalhado: corre os mesmos pedidos que a aplicação faz em produção e devolve, por praia, a cobertura obtida de cada fornecedor, as coordenadas de grelha efetivamente usadas pelo modelo, uma amostra de valores e o relatório de cada fornecedor |

Cada entrada de `scored` traz a pontuação e o escalão de todas as horas, mas os
textos explicativos (`summary`, `detail`, `breakdown`) vêm preenchidos apenas
para a hora atual — é a única que a interface explica, e construir essas frases
para as 168 horas de cada praia era o maior custo de renderização da aplicação.

As respostas de `/api/forecast` podem ficar em cache partilhada até à próxima
hora certa ou à expiração dos dados, consoante o que ocorrer primeiro.
Respostas desatualizadas usam `no-store`. Se ambos os
fornecedores essenciais falharem e não houver dados de demonstração nem uma
resposta anterior em cache, devolvem `503` com um erro tipificado, em vez de
dados inventados.

As páginas **não** consomem esta rota: sendo Server Components, chamam
diretamente `src/lib/forecast.ts`, evitando um salto HTTP na própria máquina.
A rota existe para consumo externo e para depuração, e partilha exatamente a
mesma lógica e a mesma cache.

---

## Dados de demonstração

Se os fornecedores de ondas e vento falharem, a aplicação pode apresentar a
última previsão com um aviso, até seis horas após a expiração da cache. Quando
essa previsão já não está disponível e `WAVEO_ENABLE_DEMO_DATA=true`, a
aplicação gera uma série sintética para demonstrar a interface.

Estes dados:

- são gerados a partir de uma semente fixa, portanto são reprodutíveis;
- aparecem **sempre** acompanhados de um aviso destacado no topo do ecrã;
- nunca são apresentados como previsão real;
- nunca substituem uma resposta parcial de um fornecedor: se um fornecedor
  responder, é a resposta real que é usada, mesmo que fique a faltar o outro.

Com `WAVEO_ENABLE_DEMO_DATA=false`, a aplicação mostra um estado de erro
quando os fornecedores essenciais e a previsão em cache estão indisponíveis.

---

## Testes e verificação

```bash
npm run typecheck   # tipos
npm run lint        # estilo
npm test            # testes unitários
npm run build       # compilação de produção
```

Os testes cobrem o que é fácil de errar e caro de errar em silêncio:

- `curve` — interpolação por troços, limites e suavização
- `geo` — rumos, distâncias, rosa dos ventos em pt-PT (usa O, não W),
  classificação do vento face à orientação da praia
- `time` — conversão entre hora de parede de Portugal e instantes absolutos,
  incluindo os dois instantes exatos de mudança de hora e a hora que não existe
  (01:30 no início do horário de verão)
- `tides` — deteção de extremos, alternação preia/baixa, interpolação, estágios
  e o caso sem dados
- `windows` — melhor janela, recorte, horizonte, buracos nos dados e o caso em
  que não há janela nenhuma
- `score` — o motor, com ênfase em que um fator em falta custa confiança e não
  pontuação, e em que as regras são específicas de cada praia
- `merge` — alinhamento das séries dos fornecedores, com ênfase em que uma
  lacuna fica a `null` e nunca é preenchida com zero
- `sync` — fusão dos favoritos de convidado com os da conta: união sem perdas,
  deduplicação e descarte de slugs de praias desconhecidas

Os testes de tipos, lint e unitários **não precisam de Supabase**. As políticas
RLS têm um teste próprio em SQL (`supabase/tests/rls.test.sql`), que precisa de
um projeto Supabase (local ou remoto) com as migrações aplicadas; não corre no
`npm test`.

---

## Limitações conhecidas

- **A metodologia é provisória.** Os pesos e limiares foram escolhidos para
  produzir ordenações plausíveis entre horas, praias e dias. Não foram
  validados contra observações em praia e não devem ser lidos como uma medida
  objetiva de qualidade.
- **As marés não são astronómicas.** Ver
  [Sobre as marés](#sobre-as-marés--leia-isto). Não usar para navegação.
- **As previsões são de modelo**, não observações. O Open-Meteo interpola
  grelhas de modelos globais e regionais para o ponto pedido; numa praia
  concreta, a onda que quebra pode diferir do valor de grelha.
- **Não há leitura de boias nem de câmaras.** A pontuação não sabe o que está a
  acontecer neste momento na praia.
- **Uma praia é representada por um ponto.** As coordenadas são uma referência
  ao local, não à linha de água; o mapa di-lo explicitamente.
- **Não é apresentada a hora de execução do modelo.** O Open-Meteo não a expõe.
  Em vez de inventar um valor, a interface mostra a hora em que os dados foram
  obtidos e explica a diferença.
- **Os Açores não estão incluídos.** O cálculo de hora local abrange Portugal
  continental e a Madeira.
- **Sem sessão, os favoritos vivem no `localStorage`** do browser, na chave
  `waveo:favoritos:v1`. **Com sessão (Supabase Auth), vivem na tabela
  `favourites`** e sincronizam entre dispositivos; a migração do modo
  convidado é automática e sem perdas (união, nunca apaga).
- **A fotografia de perfil é pública.** É servida pelo bucket público `avatars`
  a quem tenha o URL; não use uma imagem que não queira tornar pública.
- **O Google OAuth depende de configuração no painel do Supabase.** O fluxo de
  código está completo e testado apenas no que não exige credenciais; a entrada
  real com o Google não foi exercida neste ambiente.
- O catálogo em `src/lib/spots.ts` identifica as praias acompanhadas e permite
  especificar um ponto de previsão oceânico separado do marcador de cada praia.

### Fora do âmbito atual

Deliberadamente não incluído: subscrições, pagamentos, chat com IA e câmaras
em direto. Também fora desta vaga: alterar o email da conta (exige nova
verificação) e ligar um segundo fornecedor OAuth a uma conta já existente.
O código do Google OAuth está implementado; o que falta é a configuração
externa descrita em [Contas](#contas-opcional).

---

## Segredos e chaves de API

- **Contas (Supabase):** `NEXT_PUBLIC_SUPABASE_URL` +
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publicável, segura no browser — o
  RLS protege os dados). Esquema, triggers e políticas em
  `supabase/migrations/0001_auth_favourites.sql` e `0002_profile_avatar.sql`.
  A `service_role key` nunca é usada nem guardada. O Client Secret do Google
  vive apenas no painel do Supabase. Sem estas variáveis, a app funciona em
  modo convidado.
- Os fornecedores meteorológicos **não exigem chave de API**. A única chave do
  projeto é a do fundo de mapa (`NEXT_PUBLIC_CARTO_BASEMAP_KEY`): os tiles são
  pedidos pelo browser, pelo que a chave é pública por natureza e pode ser
  restringida por domínio no painel da CARTO. Não existe nenhum segredo no
  repositório.
- `.env.example` documenta todas as variáveis e **não contém valores reais**.
- `.gitignore` exclui `.env*`, pelo que um `.env.local` preenchido não é
  acidentalmente versionado.
- Se adicionar um fornecedor com credenciais, mantenha-as **apenas** no servidor.
  Nunca use o prefixo `NEXT_PUBLIC_` para uma chave de fornecedor de dados. A
  exceção é a chave de tiles da CARTO, que é pública e restritível por domínio.
- `.claude/settings.local.json` está igualmente excluído, por poder conter
  configuração e credenciais locais da ferramenta.

---

## Atribuição

Dados marinhos e meteorológicos por [Open-Meteo](https://open-meteo.com/),
licenciados sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Mapa © [CARTO](https://carto.com/attributions), dados ©
[OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

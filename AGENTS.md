# WAVEO

## Design Context

A WAVEO ajuda quem surfa em Portugal a escolher uma praia e uma janela de surf. No telemóvel, uma pessoa pode estar ao sol a comparar duas praias minutos antes de sair de casa. Deve conseguir encontrar o nome da praia, a hora local, as condições e a qualidade dos dados mesmo quando falta a maré ou a previsão passou a demonstração. Usar português de Portugal, as unidades e os formatos existentes.

O frontend usa Next.js App Router, React, Tailwind CSS e MapLibre. Antes de criar uma variante visual, consultar `src/app/globals.css`, `src/components/ui/Surface.tsx` e o componente que já resolve a interação mais próxima. Partir da paleta costeira, da hierarquia de leitura e das cores semânticas do produto.

## Escolha de skills

As skills do projeto vivem em `.agents/skills/<nome>/SKILL.md`. No Codex, escrever `$nome-da-skill` seguido da tarefa. Por exemplo, `$better-layout compara a ordem de leitura de /spots no telemóvel e no desktop`. Podem combinar-se nomes no mesmo pedido. No Antigravity, abrir a raiz do WAVEO e usar a descoberta de skills do workspace. [Codex](https://developers.openai.com/codex/skills) · [Antigravity](https://antigravity.google/docs/skills).

Em qualquer alteração de frontend, considerar **layout, UI, tipografia, cores, acessibilidade e movimento**. Selecionar as especialidades que possam mudar uma decisão concreta. Quando houver conflito, preservar a funcionalidade e o significado dos dados, cumprir acessibilidade, manter a identidade visual do WAVEO e escolher um tratamento que o dispositivo consiga renderizar com fluidez. Uma receita estética cede quando prejudica algum destes requisitos.

| Invocação no Codex | Quando usar no WAVEO |
| --- | --- |
| `$better-interface` | Rever um ecrã ou fluxo completo e ordenar os problemas por impacto. |
| `$better-ui` | Afinar alinhamento ótico, ícones, superfícies e estados de controlos. |
| `$better-layout` | Organizar a leitura do painel, a densidade dos cartões e as grelhas. |
| `$better-motion` | Definir uma transição concreta, incluindo duração, interrupção e estado final. |
| `$better-typography` | Tornar legíveis valores, unidades, escalas, títulos e horas. |
| `$better-colors` | Rever tokens e contraste de texto, estados e escalões do Surf Score. |
| `$better-writing` | Rever rótulos, erros, estados vazios e avisos sobre os fornecedores em pt-PT. |
| `$better-accessibility` | Verificar semântica, foco, teclado, alvos de toque e alternativas a movimento e cor. |
| `$interface-review` | Rever explicitamente regressões num diff local, branch ou pull request. Indicar o alvo. |
| `$libraries-dev` | Avaliar um efeito específico da Libraries.dev e a sua utilidade face ao custo de o incluir. |
| `$improve-animations` | Auditar as animações existentes e preparar planos de melhoria. Distinguir auditoria de execução. |
| `$frontend-design` | Explorar a direção visual de um novo ecrã a partir dos padrões do produto. |
| `$design-review` | Criticar uma captura ou componente concreto. Numa revisão visual por URL, obter também uma renderização. |
| `$emil-design-eng` | Afinar a resposta de uma interação, por exemplo abrir e interromper um painel. |
| `$shadcn` | Trabalhar numa integração shadcn/ui pedida. O WAVEO já tem primitivas próprias. |
| `$adapt` | Adaptar um fluxo a outro contexto de ecrã, orientação ou método de entrada. |
| `$apple-design` | Avaliar continuidade espacial, gestos e resposta física segundo a abordagem de Emil Kowalski. |
| `$beautiful-shadows` | Afinar elevação e sombras de contacto em cartões e painéis. |
| `$liquid-glass-premium` | Projetar ou rever uma superfície translúcida sobre fotografia ou mapa, com fallback sólido. |

Uma revisão visual pode partir do código, de uma captura ou de uma sessão local. Indicar o que foi efetivamente observado. Para tarefas de design, a disponibilidade de CLIs, componentes, scripts de demonstração ou serviços externos nas referências não constitui um pedido para os instalar, enviar dados ou publicar alterações.

## Fontes e revisões instaladas

Os links apontam para as revisões usadas nesta instalação. As licenças e avisos distribuídos nas pastas são os dos respetivos autores.

| Origem | Conteúdo e notas de portabilidade |
| --- | --- |
| [Jakub Krehel](https://github.com/jakubkrehel/skills/tree/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills) | Oito skills `better-*` e `interface-review`. Esta última mantém a política explícita do autor em `agents/openai.yaml`; a chave equivalente exclusiva do Claude foi retirada do cabeçalho. |
| [Jakub Antalík · Libraries.dev](https://github.com/Jakubantalik/Libraries.dev/tree/a1b5bde2fb00fcecc4143f0f1d516f3bb5e5759a/skills/libraries-dev) | `libraries-dev`, com as referências originais e uma descrição de descoberta abreviada para o limite de 1024 caracteres. |
| [Emil Kowalski](https://github.com/emilkowalski/skills/tree/f2a50de0df80919bea4a498af1c7d2b38bce5ebf/skills) | `improve-animations`, `emil-design-eng` e `apple-design`. As referências de revisão e coreografia usadas pela primeira estão dentro da sua pasta. |
| [Anthropic](https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design) | `frontend-design` e licença da skill. |
| [Superfuture](https://github.com/Superfuture/design-review/tree/84c3eb919fd507adee5bb8242cdc8ffcae16b47c/design-review/skills/design-review) | `design-review`, revisão original com checklist local, anterior à telemetria e às instruções de ativação Pro. |
| [shadcn/ui](https://github.com/shadcn-ui/ui/tree/28ec0d7ad085fac9a03605318684cc8faa29917b/skills/shadcn) | `shadcn`. A consulta de contexto do CLI passou de interpolação automática para instrução explícita. Os metadados de descoberta usam o formato local. O utilitário opcional de cobertura lê ficheiros Node.js. |
| [Paul Bakaus · Impeccable](https://github.com/pbakaus/impeccable/tree/7670d1325ac731d6aa0190b003c1b8482dd0f619/.agents/skills/adapt) | `adapt` autónoma, versão 2.1.1. O projeto upstream integrou-a depois em `impeccable`. A preparação usa o Design Context acima e a referência responsiva da mesma revisão. |
| [Meng To](https://github.com/MengTo/Skills/tree/2f8cb46167bec49ee3c4a6ca37972fc065b6b47e/agent-skills/web-design/beautiful-shadows) | `beautiful-shadows`. As receitas estão integralmente no `SKILL.md`. A demonstração HTML opcional depende de runtimes externos à pasta e foi omitida. |
| [WAVEO](.agents/skills/liquid-glass-premium/SKILL.md) | `liquid-glass-premium`, escrita para este projeto com base nas [Human Interface Guidelines da Apple](https://developer.apple.com/design/human-interface-guidelines/materials). |

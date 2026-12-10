# Spec — Estado do app de mesa: fora do ar e em testes

**Status:** rascunho
**Criada em:** 2026-12-10
**Escopo:** front-end
**Issue:** [#139](https://github.com/sgrande-delivery/delivery-indoor/issues/139)

## Contexto

O dev relatou em 2026-12-10 dois problemas:

- Tirou o app de mesa do ar pelo painel, e a mesa continuou abrindo o cardápio, enviando pedido e mostrando a conta.
- Marcou o app como em testes, e nada apareceu, ao contrário do `delivery-client`, que mostra uma faixa, um selo e um aviso de primeiro acesso.

Os dois têm a mesma causa. O app lê o recurso do app, e a rota já devolve os dois campos, mas o app não lê nenhum deles.

**O que o "tirar do ar" faz.** Ele não derruba o deploy na Vercel nem tira a rota do ar. O `SetAppOfflineUseCase` só chama `markOffline()` e grava `online = false` (`delivery-api`, `origin/master`, `core/RestaurantApp/Application/UseCases/SetAppOfflineUseCase.php:20-30`). O `ShowClientAppUseCase` não filtra por `online`, e o `GET /api/client/apps/{id}` continua respondendo 200 com a identidade completa. A projeção client tem os dois campos: `online` e `environment`, este último `'test' | 'production'` (`ClientAppOutput.php:16-18,51-52`). Quem bloqueia é o app.

O time confirmou isso como intenção em 2026-12-10: "tirar do ar" é só uma flag, o deploy fica na Vercel, e o sistema apenas fica inacessível, como um aviso de manutenção. Por isso nenhuma task desta feature mexe em projeto, domínio ou deploy da Vercel.

**O que o `delivery-client` faz** (`origin/master` `226c7e9f`, task 181 de lá, `.claude/sdd/24-app-v2-migration/tasks/181-app-testing-and-offline-states.md`):

- Com `online: false`, o layout raiz troca o `App` inteiro pela tela `AppOffline` (`app/layout.tsx:153`).
- Com `environment === 'test'`, liga `branding.testing` (`src/branding/branding.ts:100`). O `AppShell` monta a faixa e o sheet de primeiro acesso, e o `HomeHeader` monta o selo `Teste`.

**O que o indoor faz hoje.** O app lê a rota desde a #112 nas duas stacks. Na `master` a leitura é o `fetchApp` em `src/services/app.ts`, chamado no boot por `src/hooks/useFetchRestaurant.ts:33`. Na `feat/indoor-v2` é o `useApp` em `src/hooks/use-app.ts`. O tipo `App` declara `online` e `environment` nas duas (`src/types/app.ts`), mas nenhuma tela lê esses campos.

Isso foi decisão, não esquecimento: a spec da #112 tirou os dois do escopo porque "o indoor não tem essas superfícies hoje" (`../112-indoor-app-branding/spec.md:77`). Na v2, a task 38 descartou o `AppOffline` do port porque o indoor não lia o recurso de app (`../20-indoor-v2-foundation/tasks/38-loading-empty-error-offline-states.md:80`). Esse motivo caiu com a #112, e a nota de superado já registra que o descarte continuava só por estar fora do escopo dela (`../20-indoor-v2-foundation/plan.md:13`). A outra metade do motivo da 38 continua valendo: **o WhatsApp não é canal na mesa**.

**O `environment` não muda nada no pedido.** Fora de `core/RestaurantApp/`, nenhum código da `delivery-api` lê `AppEnvironmentEnum` (`git grep` em `origin/master`, 2026-12-10). O pedido de um app em testes vai para a cozinha e entra na conta da mesa igual ao de produção. O aviso do client diz "pedidos não são entregues nem cobrados", e na mesa isso seria falso.

**Não há tempo real para o estado do app.** O evento `restaurant_app.status_changed` do `delivery-socket-api` vai para a sala do restaurante no namespace do painel e carrega o status do pipeline de publicação, não `online` (`src/nestjs/modules/restaurant/restaurant.gateway.ts:106-113`). Nada chega ao `/board`. Então o estado vale a cada carregamento, como no client.

## Objetivo

Quando o gestor tira o app do ar, a mesa deixa de abrir o app e vê uma tela de fora do ar com a marca. A tela manda chamar o garçom. Quando o app está em testes, a mesa vê a faixa, o selo e o aviso de primeiro acesso, com uma copy que diz a verdade da mesa: o pedido vale. Em produção, nada muda. Vale na `master`, que está no ar, e na `feat/indoor-v2`, para que o corte da redesign não desfaça a feature.

## Requisitos funcionais

- **RF-01** — Com `online: false`, a tela de fora do ar substitui o app inteiro, em toda rota, com ou sem `session`, **inclusive para a mesa com conta aberta** (decisão do dev, 2026-12-10). Não sobra nada do app: nem navegação, nem barra do tablet, nem sacola, nem conta, nem cardápio.
- **RF-02** — A tela de fora do ar mostra, nesta ordem e centrada:
  - o logo do app em escala de cinza, que não monta quando não há logo;
  - o selo `Fora do ar`;
  - o título;
  - o corpo;
  - no rodapé, `powered by SGrande Delivery`.

  A copy está na tabela abaixo. A tela **não tem** botão de WhatsApp nem botão de chamar garçom (RN-04).
- **RF-03** — Com `environment: 'test'`, uma faixa persistente fica no topo de toda rota. Ela tem o ícone `science`, o título, o subtítulo e o link `Saiba mais`, que reabre o aviso de primeiro acesso.
- **RF-04** — Com `environment: 'test'`, o selo `Teste` fica ao lado do nome do app onde o nome aparece como identidade:
  - na `master`, na linha do nome da home (`src/components/index/Info.tsx`);
  - na v2, no cabeçalho de identidade do celular (`HomeHeader`) e na barra do tablet (`TableTopBar`).
- **RF-05** — Com `environment: 'test'`, o aviso de primeiro acesso abre sozinho uma vez por movimentação (decisão pendente 1), depois que o app terminou de carregar. Na `master`, isso quer dizer depois do splash. São três formas de fechar: o CTA, o backdrop e o `Esc`, e as três gravam o reconhecimento. `Saiba mais` reabre o aviso sem regravar nada.
- **RF-06** — Com `online: true` e `environment: 'production'`, nenhum elemento de fora do ar ou de teste existe no DOM.
- **RF-07** — O estado é lido a cada carregamento, pela mesma leitura que já resolve a marca. Na v2, a releitura das queries ativas na volta da conexão (`ConnectivityProvider`) também relê o app, e a tela acompanha o resultado.

### Copy

Os textos são literais. A copy de testes é a direção que o dev escolheu em 2026-12-10, "pedidos valem" (RN-05).

| Onde | Texto |
|---|---|
| Fora do ar, selo | `Fora do ar` |
| Fora do ar, título | `{title} está temporariamente fora do ar`. Sem `title`: `Estamos temporariamente fora do ar` |
| Fora do ar, corpo | `Não estamos recebendo pedidos pelo app no momento. Chame o garçom para pedir ou fechar a conta.` |
| Fora do ar, rodapé | `powered by SGrande Delivery` |
| Faixa, título | `App em fase de testes` |
| Faixa, subtítulo | `Pedidos vão para a cozinha normalmente` |
| Faixa, link | `Saiba mais`, com nome acessível `Saiba mais sobre a fase de testes` |
| Selo | `Teste` |
| Aviso, título (e `aria-label` do overlay) | `Este app está em fase de testes` |
| Aviso, corpo | `O restaurante ainda está ajustando o app. Enquanto isso:` |
| Aviso, item 1 (`receipt_long`) | `Seu pedido vale` / `Ele vai para a cozinha e entra na conta da mesa` |
| Aviso, item 2 (`credit_card`), **só na v2** | `Pagamento pelo app é cobrado` / `O que você pagar por aqui é cobrado de verdade` |
| Aviso, item 3 (`room_service`) | `Na dúvida, chame o garçom` / `Ele confirma o pedido e a conta` |
| Aviso, CTA | `Entendi` |

O item 2 só existe na v2 porque a `master` não tem pagamento pelo app: as rotas dela são `/`, `/menu`, `/menu/[url]`, `/offers`, `/cart` e `/board`.

## Regras de negócio

- **RN-01 — Na falha, o app fica no ar e em produção (fail-open).** Sem `NEXT_PUBLIC_APP_ID`, com 404, com timeout de 5 s ou com qualquer outro erro, o app é tratado como `online` e em produção. *Por quê:*
  - a leitura do app é marca com fallback (RN-02 da #112), e o `fetchApp` nunca rejeita, devolvendo `null`;
  - os projetos de mesa criados à mão não têm a variável;
  - bloquear por falha de leitura tiraria do ar um restaurante que não pediu isso.
- **RN-02 — Só o dado explícito liga cada estado.** Só `online === false` bloqueia, e só `environment === 'test'` liga o modo de testes. Campo ausente, `null` ou um terceiro valor que a API venha a inventar contam como no ar e em produção. *Por quê:* é a RN-07 do client: a tela não desenha um estado sem o dado que o afirme.
- **RN-03 — O bloqueio é de tela, não de operação.** O app não fecha, não altera e não consulta nada a mais da movimentação para bloquear. A API continua aceitando pedido e pagamento da mesa, e o PDV e o garçom continuam operando. *Por quê:* "tirar do ar" é um estado do app, não do salão. A conta aberta continua existindo e é fechada pelo garçom.
- **RN-04 — A saída é o garçom, por texto.**
  - Não há WhatsApp: o cliente está sentado no salão, e o canal que o design da mesa oferece é o garçom (task 38 da v2).
  - Não há botão de chamar garçom: a `master` não tem chamada de garçom, e na v2 o `ConnectedWaiterCallButton` depende da sessão da mesa e do socket `/board`, que a tela de fora do ar não monta (RF-01).
- **RN-05 — A copy de testes diz a verdade da mesa.** Nenhum texto diz que o pedido não é entregue ou que o pagamento não é cobrado, porque a API não trata pedido de app em testes de outro jeito (Contexto). *Por quê:* o cliente que lê "nada é cobrado" e paga, ou pede achando que não vai chegar, sai enganado pelo app. Decisão do dev, 2026-12-10.
- **RN-06 — A marca da tela de fora do ar vem do resolvedor único.** O título é o `title` e o logo é o `logoUrl`/`logoThumbUrl` do `createBranding`, com o fallback para o restaurante. Nenhum componente novo lê `app` ou `restaurant` direto para identidade. O estado entra no mesmo resolvedor, como os campos `online` e `testing` do `Branding`, nos nomes do client. *Por quê:* são as RN-01 e RN-04 da #112. A tela de fora do ar mostra a mesma marca do resto do app.
- **RN-07 — O estado acompanha a leitura, sem tempo real.** Nada chega ao `/board` quando o gestor muda o estado (Contexto). A mesa já aberta continua no estado que leu até recarregar, ou, na v2, até a releitura na volta da conexão. *Por quê:* para mudar isso seria preciso um evento novo no `delivery-socket-api`, que está fora do escopo.
- **RN-08 — A stack depende da branch, e nada atravessa.**
  - Na `master`: MUI v4, `makeStyles`, Pages Router e `@material-ui/icons`. Nada de `@mui/*`, `sx` ou `'use client'`.
  - Na `feat/indoor-v2`: MUI 9 com `styled()`, com os componentes do client (`src/components/app-offline/` e `src/components/app-testing/`) portados e traduzidos para a mesa, fora de `src/components/ui/`.
  - Os tokens `appOfflineMetrics` e `appTestingMetrics` já estão vendorados em `src/theme/component-tokens.ts` da v2, e **nenhum token é editado**.

  *Por quê:* CLAUDE.md, "Duas stacks, duas branches", e a skill `modelo-de-design`, "O DS é vendorado, não bifurcado".
- **RN-09 — A cor vem da marca em runtime.** A faixa, o selo e a caixa do ícone do aviso usam a cor secundária resolvida, como no client (`secondary.main`), e nunca um hex fixo. *Por quê:* cada restaurante tem a sua.
- **RN-10 — Nenhum alvo de toque abaixo de 44 px.** O `Saiba mais` da faixa é texto de 12 px no desenho. Ele ganha área de toque de 44 px sem mudar o desenho, e o mesmo vale para o CTA do aviso. *Por quê:* o tablet da mesa é compartilhado e manuseado na mesa.
- **RN-11 — A tela de fora do ar não depende de `session`.** Ela monta igual com mesa, sem mesa e com sessão inválida. *Por quê:* `session` é a chave da mesa, e o bloqueio é do app, que vale antes de qualquer mesa.

## Referência de design

**Não nasce protótipo novo** (decisão do dev, 2026-12-10). A referência é o canvas do client, [Brasa Punch](https://claude.ai/code/artifact/00f39abb-79e7-4225-ab1a-18a339df7e41), página `Brasa Punch - Estados do App`, nas células `Início · fora do ar`, `Início · em testes`, `Início desktop · fora do ar` e `Início desktop · em testes` e na seção de componentes (faixa, selo e sheet). Delas valem o layout, a hierarquia, as medidas e os estados. Valem também na transcrição que o client já fez em código, em `src/components/app-offline/` e `src/components/app-testing/` de `origin/master` `226c7e9f`, e na tabela de anatomia da task 181 de lá.

O canvas não desenha a mesa, e o que muda nela está nesta spec:

- não há botão de WhatsApp na tela de fora do ar nem link de WhatsApp no aviso (RN-04);
- a copy é a da seção "Copy", não a do canvas (RN-05);
- o aviso tem dois itens na `master` e três na v2.

O canvas desenha só o celular e o desktop de 1440. No tablet da v2, o aviso segue o degrau do `Overlay`: sheet abaixo de 1024 (tablet em pé, 820) e diálogo a partir dele (tablet deitado, 1180). A tela de fora do ar ocupa o aparelho inteiro nos três formatos.

O canvas do indoor, [Brasa Punch Indoor](https://claude.ai/artifact/E8mKAq2MKaCRXcRVLeDh1u), não desenha esses estados.

Token (cor, fonte, raio, espaçamento, sombra) vem do design system, nunca do canvas. Na v2, vem de `src/theme/component-tokens.ts` e de `design-system/tokens.json`. Na `master`, vem do tema v1, com as medidas transcritas da task 181 do client. A implementação é sempre componente do projeto.

## Fora do escopo

- **Mudar o estado sem recarregar.** Exige um evento novo no `/board` do `delivery-socket-api` (RN-07). Se for pedido, nasce como spec lá.
- **Bloquear na API.** A API continua aceitando pedido e pagamento da mesa de um app fora do ar (RN-03).
- **Mudar o comportamento do pedido em app de testes.** Hoje o `environment` é só rótulo, e a feature apenas o mostra.
- **O que o servidor renderiza.** Na `master`, `<title>`, `og:*`, `theme-color` e manifest (`pages/_document.tsx`, `getStaticProps`/`getServerSideProps`, entregues pela #116) continuam com a marca, sem estado. A v2 não tem metadata de servidor.
- **A faixa desktop de uma linha** (`Início desktop · em testes`). O client também a adiou. A faixa do celular vale em toda largura.
- **Botão de chamar garçom na tela de fora do ar** (RN-04).
- **Splash, ícones de PWA, `version` e `path`** do recurso de app.
- **Qualquer mudança no painel** (`delivery-admin`).

## Critérios de aceitação

- [ ] Nas duas stacks, com `online: false`, toda rota mostra só a tela de fora do ar, com e sem `session` e com mesa de conta aberta. Na `master`: `/`, `/menu`, `/menu/[url]`, `/offers`, `/cart` e `/board`. Na v2: as rotas do cardápio, da sacola, da conta e do pagamento.
- [ ] A tela de fora do ar tem o logo cinza, o selo, o título com o `title` do app, o corpo e o rodapé da seção "Copy". Sem logo, o círculo não monta. Sem título, entra a frase impessoal.
- [ ] Com `environment: 'test'`:
  - a faixa aparece em toda rota;
  - o selo `Teste` aparece ao lado do nome nos pontos de RF-04;
  - o aviso abre sozinho uma vez por movimentação, e não abre na mesma movimentação depois de dispensado;
  - `Saiba mais` reabre o aviso.
- [ ] Com `online: true` e `environment: 'production'`, nenhum elemento de teste ou de fora do ar existe no DOM.
- [ ] Sem `NEXT_PUBLIC_APP_ID`, com o `/apps` respondendo 404 e com o `/apps` sem resposta, o app abre normalmente, no ar e sem faixa (RN-01).
- [ ] Nenhum texto novo contém `não são entregues`, `nenhuma cobrança`, `simulad` ou `WhatsApp`.
- [ ] Nenhum alvo de toque novo mede menos de 44 px, medido no navegador.
- [ ] Na `master`, `grep -rn "@mui/\|'use client'" src pages` não acha nada novo. Na v2, nada muda em `src/components/ui/` nem em `src/theme/`.
- [ ] O `tsc`, o `eslint` e o build passam nas duas stacks.
- [ ] Validado no navegador, com prints, nos dois estados e com o app em produção. Na `master`: celular e desktop. Na v2: celular, tablet em pé e tablet deitado.

## Decisões pendentes

| # | Tema | Recomendação default |
|---|------|----------------------|
| 1 | Por quanto tempo vale o "já li" do aviso de testes | **Por movimentação.** A chave do `localStorage` leva o uuid da `session` (`app_testing_acknowledged:<session>`). Sem `session`, a chave é uma por aparelho. *Por quê:* o tablet é compartilhado, e a flag por aparelho do client esconderia o aviso de todo cliente depois do primeiro. Cada mesa aberta é gente nova. O acesso ao `localStorage` segue o molde do client (`try/catch` e memória de sessão quando o storage lança) |
| 2 | Se a v2 espera o app antes de montar a mesa | **Não espera.** Enquanto o `useApp` está pendente, o app monta como hoje. Quando resolve com `online: false`, a tela de fora do ar substitui tudo, e a sessão e o socket desmontam. *Por quê:* esperar atrasaria pela latência do `/apps` (até 5 s no timeout) todo carregamento de toda loja no ar, para evitar um piscar que só acontece no caso raro. Na `master` a questão não existe, porque o splash já espera o app |
| 3 | Onde o selo `Teste` entra na `master` | **Só na linha do nome da home** (`Info.tsx`), depois do PR #119. *Por quê:* o cabeçalho da `master` (`Header.js`) mostra só o logo, sem nome, e não há outro lugar em que o nome seja identidade |

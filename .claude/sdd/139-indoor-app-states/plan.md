# Plan — Estado do app de mesa: fora do ar e em testes

**Spec:** [spec.md](./spec.md)
**Issue da feature:** [#139](https://github.com/sgrande-delivery/delivery-indoor/issues/139)
**Branch de trabalho:** uma por task (`task/<id>-<slug>`), cortada da base da linha. As tasks da `master` saem da `master`, e as da redesign saem da `feat/indoor-v2`.

## Abordagem técnica

Nenhum contrato novo: `GET /apps/{NEXT_PUBLIC_APP_ID}` já devolve `online` e `environment` (`delivery-api`, `core/RestaurantApp/Application/DTO/ClientAppOutput.php:16-18,51-52`), e as duas stacks já o leem desde a #112. A feature é ler os dois campos no resolvedor da marca e montar três superfícies em cada stack: a tela de fora do ar, a faixa com o aviso e o selo.

### `master` (v1 em produção)

- **O resolvedor.** O `Branding` (`src/branding/branding.ts:12-21`) ganha `online: boolean` e `testing: boolean`, e o `createBranding` (`:68`) os resolve como no client: `online: app?.online !== false`, `testing: app?.environment === 'test'` (RN-01, RN-02). A marca já chega ao Redux pelo boot (`src/hooks/useFetchRestaurant.ts:33-37`, `state.branding`), então as telas leem `state.branding.online` e `state.branding.testing`.
- **O portão de fora do ar** fica em `src/App.tsx`. O splash (`:138`, `InitialLoading`, `position: fixed`, `zIndex: 1500`) cobre a tela até o `/restaurants` e o `/apps` resolverem. Quando `branding.online` é `false`, o `App` renderiza a tela de fora do ar no lugar do `BottomNavigator` e da árvore de `FirebaseProvider` → `LayoutHandler` → `Component` (`:139-150`). Ela fica dentro do `ThemeProvider`, para herdar as cores da marca.
- **A tela de fora do ar** é nova, em `src/components/app-offline/`, com MUI v4 e `makeStyles`. As medidas vêm da tabela "Fora do ar" da task 181 do client, a tipografia é a do tema v1 e o logo usa o `logoUrl` da marca.
- **O app em testes** vive em `src/components/app-testing/`: faixa, selo, aviso e a flag de reconhecimento.
  - **A faixa** entra no topo das duas molduras de página, `IndexLayout` e `DefaultLayout` (`src/components/layout/LayoutHandler.tsx`). O `Header.js` é `position: fixed` (`:32`), e a faixa não pode ficar coberta por ele: a task mede e acerta o deslocamento.
  - **O selo** entra na linha do nome da home (`src/components/index/Info.tsx`, hoje `:118-121`), que o PR #119 passa a ler do `title` da marca.
  - **O aviso** é o diálogo da stack, MUI v4 `Dialog`, no molde de `src/components/dialog/`.
- **O ícone de laboratório** na `master` é o `@material-ui/icons` instalado (`^4.9.1` no `package.json`). A task confere se a versão instalada tem `Science`. Se não tiver, registra o substituto.

### `feat/indoor-v2` (a redesign)

- **O resolvedor.** O `Branding` (`src/branding/branding.ts:12-20`) ganha `online` e `testing`, com a mesma resolução. A #117 os deixou fora "porque nenhuma superfície da v2 os lê" (`../112-indoor-app-branding/tasks/117-v2-app-branding.md:114`), e agora as superfícies existem.
- **O portão de fora do ar** é um componente novo montado em `src/App.tsx`, **entre o `ConnectivityProvider` (`:35`) e o `BoardSessionProvider` (`:36`)**. Com `useBranding()?.online === false`, ele renderiza a tela de fora do ar no lugar da sessão, do `BoardRealtime`, dos providers de pessoa e de pagamento e do `AppShell`. Enquanto a marca não resolveu (`null`), ele deixa a árvore montar, conforme a decisão pendente 2.
- **A tela de fora do ar** é o port de `src/components/app-offline/` do client (`origin/master` `226c7e9f`): `AppOffline`, `AppOfflineLogo` e `AppOfflineStatus`. Sem `AppOfflineWhatsApp` e sem as props de WhatsApp, com a copy da spec. As medidas são o `appOfflineMetrics`, já vendorado (`src/theme/component-tokens.ts:5357`). A v2 não tem `PLATFORM_PRODUCT_NAME`, e o rodapé ganha a constante fora de `src/theme/` e de `src/components/ui/`.
- **O app em testes** é o port de `src/components/app-testing/` do client: `AppTestingNotice`, `AppTestingBanner`, `AppTestingBadge`, `AppTestingSheet` e `app-testing-acknowledgement.ts`. As medidas são o `appTestingMetrics` (`component-tokens.ts:5263`).
  - **A faixa e o aviso.** O `AppTestingNotice` entra no `AppShell` (`src/components/shell/AppShell.tsx`), entre o `TopBarSlot` (`:183`) e o `OfflineBanner` (`:192`): abaixo da barra do tablet, acima do banner de conexão e fora da região que rola.
  - **O aviso** é o `Overlay` com `aria-label`, CTA `Button variant="inverse"` e os três itens da v2. Sem link de WhatsApp.
  - **A flag** passa a ter chave por movimentação, lida de `useBoardSession().sessionId` (decisão pendente 1).
  - **A abertura automática** espera a marca resolvida (`useBranding() !== null`), que é o equivalente do "depois do splash" do client: a v2 não tem splash.
- **O selo** entra no `NameRow` do `HomeHeader` (`src/components/menu/HomeHeader.tsx:70-75`), que a #125 deixou flex com `gap` justamente para ele, e ao lado do nome na `TableTopBar` (`src/components/shell/TableTopBar.tsx:141`).
- **Os ícones** `science`, `receipt_long`, `credit_card` e `room_service` já estão no subset (`src/components/ui/icon-names.ts`, conferido em 2026-12-10). Nenhum ícone entra.
- **Sandbox.** Os dois estados entram em `/sandbox/estados` (`app/sandbox/estados/_components/StatesSandbox.tsx`), como o `AppStatesPanel` do client, para a validação não depender de mexer no banco.

## Decisões arquiteturais

- **Na `master`, o portão é só de tela.** Os hooks de `src/App.tsx:49-55` continuam rodando com o app fora do ar: `useFetchBoardMovement`, `useSocketEvents`, `useBoardControlSocket` e `useFetchPromotions`. *Por quê:* tirá-los do `App` reordena o boot do app em produção por um caso raro. A tela de fora do ar não renderiza nada do que eles produzem, e o splash já espera o `/apps`, então não há piscar.
- **Na v2, o portão fica acima da sessão e abaixo da conectividade.** Fora do ar, a sessão da mesa e o socket `/board` desmontam pelo cleanup que já existe. Como o `ConnectivityProvider` continua montado, a releitura na volta da conexão (RF-07) segue valendo para a própria tela de fora do ar.
- **O estado entra no `Branding`, não em leitura paralela do `App`** (RN-06). Com isso, o portão, a faixa, o selo e o aviso leem a mesma fonte, e o fail-open (RN-01) fica num lugar só.
- **Na v2, os componentes são portados. Na `master`, são reescritos.** Os do client ficam fora de `src/components/ui/`, então o port não é DS vendorado e a cópia passa a ser do indoor, traduzida para a mesa. Na `master` não há o que portar (RN-08).

## Tasks

| # | Task | Base | Issue | Arquivo | Depende de | Status |
|---|------|------|-------|---------|------------|--------|
| 01 | Tela de fora do ar no lugar do app quando `online` é `false` | `master` | [#140](https://github.com/sgrande-delivery/delivery-indoor/issues/140) | [140-app-offline-screen.md](./tasks/140-app-offline-screen.md) | — | shipped |
| 02 | Faixa, selo e aviso de primeiro acesso do app em testes | `master` | — | — | 01 · PR #119 | a especificar |
| 03 | Tela de fora do ar no lugar do app quando `online` é `false` | `feat/indoor-v2` | [#141](https://github.com/sgrande-delivery/delivery-indoor/issues/141) | [141-v2-app-offline-screen.md](./tasks/141-v2-app-offline-screen.md) | — | shipped |
| 04 | Faixa, selo e aviso de primeiro acesso do app em testes | `feat/indoor-v2` | [#143](https://github.com/sgrande-delivery/delivery-indoor/issues/143) | [143-v2-app-testing-notice.md](./tasks/143-v2-app-testing-notice.md) | 03 | shipped |

Status: `a especificar` → `pendente` → `executada` → `shipped`.

## Ordem de execução

Duas ondas, por stack em paralelo:

1. **01 e 03, lado a lado.** São independentes: uma em cada base, sem arquivo em comum.
2. **02 depois da 01, e 04 depois da 03.** A dependência é de arquivo: as duas mexem no mesmo `Branding` e na mesma raiz do app que a task de fora do ar acabou de tocar.

A 02 tem uma dependência a mais: o **PR #119** (task 115 da #112, logo e nome do app nas telas da `master`) ainda está aberto, e o selo entra na linha do nome que ele reescreve em `Info.tsx`. Cortar a 02 antes do merge do #119 cria conflito na mesma linha.

**Ordem de deploy:** nenhuma. Push na `master` é deploy em todos os restaurantes (CLAUDE.md), e a feature é inerte para quem está no ar e em produção (RF-06). Mesmo assim, o restaurante cujo app está marcado em testes no painel passa a ver a faixa no deploy da 02, e o que está fora do ar passa a ver a tela de fora do ar no deploy da 01. Conferir no painel quais apps de mesa estão hoje com `online = false` ou `environment = 'test'` antes do merge, para que ninguém saia do ar por surpresa.

## Aprendizados que valem para as próximas tasks

- **Na `master`, a tela inteira mede `height: 100%`, não `100vh`.** O `src/styles/global.css` trava `html`, `body` e `#__next` com `overflow: hidden; height: 100%`. Com `100vh`, a raiz cresce além da janela, nada rola, e o fim do conteúdo some em tela baixa (review da #140). A faixa da task 02 entra nesse mesmo contêiner.
- **`innerText` não serve para provar ausência de texto.** Ele aplica o `text-transform`, e o selo `FORA DO AR` passaria por uma checagem de `Fora do ar`. Use `textContent.toLowerCase()`. Na v2, `main h1` também não serve, porque o cardápio tem o próprio `<h1>` dentro do `<main>` do shell.
- **O `/board` desconecta, mas o WebSocket não fecha.** O `/client` do `RestaurantStateListener` fica acima do portão e divide o mesmo Manager do socket.io. Prove a saída do namespace pelo log do stub, não pelo `close` do WebSocket (validação da #141).
- **O toast "Conexão restabelecida" aparece por cima da tela de fora do ar da v2**, mas não cobre o `powered by`: fica 38 a 40 px acima dele, nos três formatos. Está como follow-up baixo na #141.
- **`text-wrap: balance` no título e no corpo das telas de estado.** O nome do tenant varia, e sem isso a última linha fica com uma palavra só. Vale para o aviso de testes das tasks 02 e 04.
- **O aviso de testes e o modal do produto abrem juntos** com `/?session=<A>&product=<id>`. Na v2, os dois são `role="dialog"` com `z-index` 1300, e o aviso fica por cima por vir depois no DOM: o primeiro `Esc` fecha o aviso, e o segundo fecha o produto e limpa o `?product=` (validação da #143). A task 02 precisa conferir a mesma ordem com o `Dialog` do MUI v4.
- **Stub de socket para validar sem o `delivery-socket-api`:** `~/workspace/sgrande-delivery/.qa-evidence/139-indoor-app-states/scripts/socket-stub.js`, na porta 3463, com `NEXT_PUBLIC_SOCKET=http://127.0.0.1:3463`. Ele loga connect, disconnect e os eventos recebidos.

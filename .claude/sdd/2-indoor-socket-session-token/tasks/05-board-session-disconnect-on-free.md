# 05 — `/board` derruba o indoor da mesa liberada

**Issue:** [sgrande-delivery/delivery-socket-api#77](https://github.com/sgrande-delivery/delivery-socket-api/issues/77)
**Feature:** [Credencial de sessão de mesa no socket do indoor](../spec.md) — issue [#2](https://github.com/sgrande-delivery/delivery-indoor/issues/2)
**Tipo:** feature
**Repo:** **`delivery-socket-api`**. Esta task **não** é implementada neste repositório: roda pelo `/execute` do `delivery-socket-api`, com o caminho completo deste arquivo, e o status volta para o `plan.md` daqui
**Depende de:** 04 (`client.data.boardMovementId`)
**Status:** shipped ([socket-api#98](https://github.com/sgrande-delivery/delivery-socket-api/pull/98))

## Objetivo

Quando a API avisa que a mesa foi liberada, o `BoardGateway` derruba os sockets do indoor cuja credencial é daquela movimentação. É assim que o socket, que não tem banco, cumpre o "movimentação aberta no momento do uso" do contrato: a credencial deixa de dar tempo real no instante em que a mesa fecha, e não 24 h depois, no `exp`. O `board_session_completed` continua saindo igual, e o admin inscrito na mesma sala não cai.

## Contexto

- **O único fechador.** A movimentação só vai para `is_open = false` no `FreeBoardMovementUseCase` da `delivery-api` (`core/Board/Application/UseCases/FreeBoardMovementUseCase.php:62`), que avisa o socket em `:91`:

  ```php
  $socket->send($movement->toArray(), 'patch', "/board-sessions/$movement->board_id/free");
  ```

- **Armadilha: o `:id` do path é o `board_id`, não a movimentação.** Os outros emissores da sala usam o id da movimentação no path (`/board-sessions/{$movement->id}/totals-changed`, `/{$order->board_movement_id}/products`). O `free` não usa. A movimentação é o **`id` do payload**, que é `$movement->toArray()`. Por isso o controller (`src/nestjs/modules/board/board.controller.ts:15-20`) ignora o `:id` e repassa só o corpo, e esta task também não o usa.
- **Estado atual do emissor.** `board.gateway.ts:122-129`: `free(session: any)` emite `board_session_completed` em `restaurantRoom(session.restaurant_uuid)` e devolve `{ event, message: 'OK' }`. O indoor não está nessa sala, então hoje ele não fica sabendo que a mesa fechou.
- **Por que derrubar, e não mandar um evento.** Formato novo pede evento novo (`CLAUDE.md` de lá), e o cliente não precisa dele. O `disconnect` com `reason === 'io server disconnect'` já é distinguível de queda de rede, o socket.io-client não reconecta depois dele, e a tela relê a movimentação pelo REST para saber se ela fechou (#23 na v2). Ver **RF-04** e **RF-06** da spec.
- **Por que só quem tem credencial:** o `delivery-admin` se inscreve em `board_session:<id>` para acompanhar a mesa (`useBoardControlSocketEvents.ts`) e não tem `boardMovementId`. Ele não pode cair (**RN-07**). O indoor anônimo da transição também não é tocado: a sala de uma movimentação fechada não recebe mais nada, e a `06` o tira de vez.
- **Resíduo aceito** (**RN-03**, decisão pendente #4 com o default assumido): o socket é stateless e reinicia a cada deploy. Um token de mesa já fechada, ainda dentro do `exp`, reconecta depois de um restart e se inscreve numa sala silenciosa, porque cada abertura de mesa é um UUID novo. Guardar uma lista de movimentações fechadas em memória contraria o desenho do serviço e se perde no mesmo restart.
- **Uma instância só, sem adapter Redis** (`CLAUDE.md` de lá): o `fetchSockets()` vê os sockets deste processo, que hoje são todos.
- Cobre **RF-04** e **RN-03**.

## Mudanças

### 1. `free` derruba os sockets da movimentação

`src/nestjs/modules/board/board.gateway.ts` (alterado), `free` (`:122-129`):

1. Emitir `board_session_completed` **exatamente como hoje**: mesma sala, mesmo payload, mesma ordem (antes de derrubar).
2. Se `isUuid(session?.id)`, buscar os sockets do namespace e derrubar os que têm `data.boardMovementId === session.id`:

   ```ts
   const sockets = await this.namespace.fetchSockets();

   for (const socket of sockets) {
     if (socket.data.boardMovementId === movementId) {
       socket.disconnect(false);
     }
   }
   ```

   Usar o namespace inteiro, e não só `in(boardSessionRoom(id))`: um socket com credencial que ainda não emitiu o `subscribe_channel` também tem de cair. O filtro por `data` segue o molde do `UserGateway` (`client_chat.*`).

   `disconnect(false)`, e não `disconnect(true)`: no socket.io 4.x, `disconnect(true)` fecha a conexão multiplexada e derruba todo namespace da página, inclusive o `/client`, que não tem credencial. O `false` fecha só o `/board`, e o cliente recebe o mesmo `io server disconnect`. *Corrigido na execução, em 2026-12-04; a task pedia `true`. Ver `## Implementação`.*
3. Logar quantos sockets caíram, com `boardSessionRoom(id)`, sem token.
4. Payload sem `id` UUID: emitir como hoje, não derrubar ninguém, e logar um `warn`. Não virar `IGNORED`: o emissor é legado com `any`, e a guarda de `restaurant_uuid` dele está fora do escopo (feature 28, "Fora do escopo").

`free` passa a ser `async`, e o controller (`board.controller.ts:15-20`) devolve a `Promise`, que o Nest resolve. A resposta continua `{ event: 'board_session_completed', message: 'OK' }`. Se o executor preferir manter o `free` síncrono e derrubar em segundo plano, precisa tratar a rejeição do `fetchSockets()`, sem `Promise` solta.

`session` ganha um tipo mínimo (`{ id?: unknown; restaurant_uuid?: unknown }` ou equivalente) no lugar do `any`, sem mudar o que é emitido. O `CLAUDE.md` de lá proíbe `any` em código novo.

## Testes

Suíte Jest, com `createFakeNamespace`/`connectFakeSocket` de `src/nestjs/modules/shared/fake-namespace.testing-spec.ts`. O `fetchSockets()` dele resolve num tick posterior, como o real.

### `board.gateway.spec.ts` (atualizado)

- Fixture: indoor com credencial de M1 (inscrito em M1), indoor com credencial de M1 **não** inscrito, indoor com credencial de M2, indoor anônimo inscrito em M1, e admin (cookie) inscrito em M1.
- `free({ id: M1, restaurant_uuid: R, … })`:
  - os dois indoor de M1 caem (`disconnect(false)`, que fecha só o namespace `/board`)
  - o de M2, o anônimo e o admin continuam
  - `board_session_completed` chega a `restaurant:R` com o payload recebido, igual ao de hoje
- `free` com `id` ausente, `''` ou não UUID: ninguém cai, `warn`, e a emissão para `restaurant:R` continua igual
- O retorno continua `{ event: 'board_session_completed', message: 'OK' }`
- O `room-targets.spec.ts` continua verde

### Integração / sanity

- `npm run lint`, `npx tsc -p tsconfig.build.json --noEmit --incremental false`, `npm run test`
- Manual: dois `socket.io-client` indoor com credencial (M1 e M2) e o painel de dev com M1 aberta. `curl -X PATCH http://localhost:3002/board-sessions/<board_id>/free -H "Authorization: Bearer $API_SECRET" -H "Content-Type: application/json" -d '{"id":"<M1>","restaurant_uuid":"<R>"}'`. Cai só o cliente de M1, com `reason === 'io server disconnect'`. O painel recebe `board_session_completed` e continua conectado
- Ponta a ponta: liberar a mesa pelo PDV de dev derruba o indoor daquela mesa

## Critérios de aceitação

- [x] `PATCH /board-sessions/:boardId/free` com o payload da movimentação M1 derruba todos os sockets com `data.boardMovementId === M1`, inscritos ou não
- [x] Sockets do admin, indoor de outra movimentação e indoor anônimo não caem
- [x] `board_session_completed` sai para `restaurant:<uuid>` com o payload de hoje, e a resposta HTTP é a de hoje
- [x] Payload sem `id` UUID não derruba ninguém e loga `warn`
- [x] O `:id` do path não é usado para decidir quem cai
- [x] Nenhum log contém token. Nenhum nome de evento ou payload mudou
- [x] `npm run test` passando

## Fora de escopo

- Consultar a API no handshake ou no `subscribe_channel` para saber se a mesa está aberta (alternativa da decisão pendente #4)
- Evento novo avisando o indoor de que a mesa fechou
- Mudar o path que a API chama (`/board-sessions/{board_id}/free`): é contrato da `delivery-api`, e esta task se adapta a ele
- Guarda `IGNORED` de `restaurant_uuid` no `free` e nos outros emissores legados
- Recusar conexão sem credencial: `06`

## Branch

No `delivery-socket-api`: `task/05-board-session-disconnect-on-free`, cortada de `origin/task/04-board-gateway-accept-session-token` (`c3c7e0c`, PR socket-api#97 ainda em review) em 2026-12-04, na worktree `~/workspace/sgrande-delivery/.worktrees/socket-05-board-session-disconnect-on-free`. O PR abre contra a branch da 04 enquanto a #97 não mergear.

## Implementação

**Concluída em:** 2026-12-04, na worktree `~/workspace/sgrande-delivery/.worktrees/socket-05-board-session-disconnect-on-free` (branch `task/05-board-session-disconnect-on-free`, de `origin/task/04-board-gateway-accept-session-token` `c3c7e0c`). Sem commit.

### Contrato entregue

Nenhum evento novo, nenhum payload alterado, nenhuma rota nova. O que muda é o efeito do `PATCH` que a API já chama:

| Rota | Body | Efeito |
|---|---|---|
| `PATCH /board-sessions/:boardId/free` (o `:boardId` é ignorado, como antes) | `$movement->toArray()`: o `id` é o UUID da movimentação, o `restaurant_uuid` vem do `$appends` do model | 1. `board_session_completed` para `restaurant:<restaurant_uuid>`, com o body intacto, **como hoje e antes de derrubar**. 2. Se o `id` é UUID: `fetchSockets()` no namespace `/board` inteiro e `disconnect(false)` de todo socket com `data.boardMovementId === id`, inscrito em `board_session:<id>` ou não. 3. Resposta `200 { "event": "board_session_completed", "message": "OK" }`, como hoje |

No cliente, o `/board` derrubado recebe `disconnect` com `reason === 'io server disconnect'` e não reconecta sozinho. O `/client` da mesma página continua conectado (ver a primeira decisão abaixo).

O payload conferido contra a `delivery-api` `origin/master`: `FreeBoardMovementUseCase::sendToSocket` (`:90-94`) manda `$movement->toArray()` para `"/board-sessions/$movement->board_id/free"`; o model `Core\Board\Infra\DB\Eloquent\Model\BoardMovement` usa `HasUuid`, com `$keyType = 'string'` e `$incrementing = false` (`:41-45`), e põe `restaurant_uuid` em `$appends` (`:80-81`). Nenhuma divergência com a task.

**As duas linhas de log do `free`:**

```
LOG  [BoardGateway] board_session_completed disconnected <n> indoor socket(s) of board_session:<id>
WARN [BoardGateway] board_session_completed disconnect skipped: id is not a uuid, got <valor>
```

A primeira sai sempre que o `id` é UUID, inclusive com `0`. Nenhuma das duas leva token nem claim: o `<valor>` é o `id` do body da API, passado pelo `describeRejectedValue` (cortado em 120 caracteres).

### Arquivos

- `src/nestjs/modules/board/board.gateway.ts` — tipo `BoardSessionFreedPayload` (`{ id?: unknown; restaurant_uuid: string; [field: string]: unknown }`) no lugar do `any`; `free` passa a `async`, emite como antes e depois chama o privado `disconnectFreedSession(session.id)`, que confere `isUuid`, busca com `this.namespace.fetchSockets()`, filtra por `data.boardMovementId`, derruba com `disconnect(false)` e loga a contagem. `handleConnection`, `describeBoardClient` e `resolveSessionChannel` intocados
- `src/nestjs/modules/board/board.controller.ts` — o `PATCH /:id/free` recebe `BoardSessionFreedPayload` e devolve `Promise<BoardEmitResult>`, que o Nest resolve antes do `HttpInterceptor`
- `src/nestjs/modules/board/board.gateway.spec.ts` — suíte nova `BoardGateway free disconnects the indoor whose credential is the freed movement` (14 casos), com tokens assinados por `jsonwebtoken.sign` e a fixture da task: indoor com credencial de M1 inscrito, indoor com credencial de M1 **não** inscrito, indoor com credencial de M2 inscrito em M2, indoor anônimo inscrito em M1, admin (cookie) inscrito em M1. Cobre: os dois de M1 caem, e só eles; caem com `disconnect(false)`; admin, M2 e anônimo ficam; `board_session_completed` uma vez, para `restaurant:<uuid>`, com o mesmo objeto recebido e só o admin o recebe; emissão antes da primeira queda (`invocationCallOrder`); retorno `OK`; a linha de log exata e nenhum token nem segmento de token nos logs; movimento sem indoor loga `0`; `id` ausente, `null`, `''`, não UUID e o `board_id` numérico: ninguém cai, `fetchSockets` nem é chamado, `warn` exato, emissão igual. Fora da suíte nova, só o helper `emitAllStoreEvents` do describe `subscribe_channel and session channel` mudou: virou `async` e aguarda o `free` (e as duas chamadas dele ganharam `await`)
- `src/nestjs/modules/board/board.controller.spec.ts` — suíte nova `PATCH /board-sessions/:boardId/free` (5 casos, supertest no app Nest real): `200` com o corpo de hoje, emissão com o body intacto, só o indoor de M1 cai, e o `HttpInterceptor` ainda loga `Socket event:board_session_completed processed`; path `/board-sessions/<M1>/free` com body de M2 derruba **só** o de M2; body sem `id`: `200`, ninguém cai, `warn`; `401` sem `Authorization` e com segredo errado, sem emissão nem queda
- `src/nestjs/modules/shared/store-emitters.spec.ts` — a linha do `free` faz cast do `unknown` para `BoardSessionFreedPayload` (o `ts-jest` checa tipo, e `unknown` não compila mais), e o teste do `it.each` virou `async` com `await invoke(...)`

### Compatibilidade

- Eventos e payloads alterados: **nenhum**. `events.ts`, `Gateway` base, `SocketAuthService` e os outros namespaces intocados
- Resposta HTTP do `free`: a mesma (`200`, `{ event, message: 'OK' }`). Body sem `id`: `200 OK` com `warn`. Body ausente: `500`, **como hoje**, porque o `session.restaurant_uuid` ainda lança antes de emitir (a linha é a mesma da base, `c3c7e0c:207`; medido no teste manual). A guarda `IGNORED` disso continua fora do escopo
- Quem cai: só socket com `data.boardMovementId`, que só o caminho indoor com credencial aceita grava (task `04`). Admin, PDV e indoor anônimo nunca caem por aqui

### Variáveis de ambiente novas

- Nenhuma

### Decisões que tomei por conta própria

- **`disconnect(false)`, e não o `disconnect(true)` da task.** Medido no teste manual: o indoor abre `/board` e `/client` com `io()` na mesma origem, sem `forceNew` nem `multiplex: false` (`delivery-indoor` `master`: `src/hooks/use-board-socket.ts:6`, `src/hooks/use-client-socket.ts:6`, `src/store/socket-store.ts:47-55`), então os dois dividem o Manager e a conexão de transporte. No `socket.io` 4.8.3, `Socket.disconnect(true)` chama `client._disconnect()` (`dist/socket.js:595-596`), que desconecta **todos** os namespaces daquela conexão (`dist/client.js:114-119`). Com `true`, o `/client` da página de M1 recebeu `disconnect reason=io server disconnect` e ficou desconectado. É um socket sem credencial (RN-05), e a RF-04 só derruba os com credencial. Com `false`, só o `/board` cai, com o mesmo `io server disconnect`, e o `/client` continua (medido). Não há perda de segurança: com `true` ou `false`, um cliente que ignora a queda pode reconectar com o token ainda no `exp` e cair na sala silenciosa (RN-03). Voltar para `true` é trocar um literal e dois `toEqual([[false]])`
- **Tipo `BoardSessionFreedPayload` com `restaurant_uuid: string`, e não `unknown`.** O `restaurantRoom` recebe `string`, e a API tipa `getRestaurantUuidAttribute(): string`. Com `unknown`, emitir "exatamente como hoje" pediria cast ou `String()`. O `id` fica `unknown` porque é conferido com `isUuid` antes de virar critério de queda, e a assinatura de índice (`[field: string]: unknown`) diz que o body inteiro é reemitido e mantém compilando os chamadores que passam campos a mais
- **A rejeição do `fetchSockets()` sobe para o Nest (500), sem `catch`.** A emissão já saiu nessa hora. A API não refaz a chamada (`SocketService::send` com `suppressException = true` só loga `SocketService send error`), então não há reemissão. Não há `Promise` solta: o controller devolve a `Promise`. Com o adapter em memória o `fetchSockets()` não rejeita na prática
- **Filtro só por `data.boardMovementId`**, sem conferir `app` nem o `restaurant_uuid` do body. Só o caminho indoor com credencial grava o campo, e a credencial já foi conferida contra a loja do handshake na `04`. O UUID da movimentação é único. Comparação estrita, com caixa, como na `04`
- **A contagem é logada mesmo quando é `0`.** Liberar mesa sem indoor com credencial é o caso comum até a `02` estar em todas as abas, e a linha mostra que o `free` chegou e que o filtro rodou
- **Helper privado `disconnectFreedSession`**, e não o loop dentro do `free`. O `free` fica emitir → derrubar → responder, e o helper fica longe dos três trechos que a `06` mexe
- **Testes também no controller**, além do `board.gateway.spec.ts` que a task lista. "Resposta HTTP de hoje" e "o `:id` do path não decide quem cai" só se provam pela rota. A `06` não mexe nesse arquivo
- **Dois testes existentes tocados**, além das suítes novas: o `emitAllStoreEvents` (`async` + `await`) e o `store-emitters.spec.ts` (cast + `await`). Sem isso, o `store-emitters` não compila no `ts-jest` e o `free` sem `await` daria um `no-floating-promises` novo no lint. Pode haver conflito trivial no rebase da `06` se ela mexer no `emitAllStoreEvents`
- **Teste manual num servidor reduzido** (`LoggerModule` + `SharedModule` + `BoardModule` + `ClientModule`, porta 3098, segredos de teste, scripts em `/tmp` apagados depois), com o `socket.io-client` 4.6.1 que o próprio `delivery-indoor` usa, lido do `node_modules` dele (nada instalado)

### Verificação

- `npm run lint`: 0 erros, 1 warning preexistente em `src/main.ts:29` (`no-floating-promises`)
- `npx tsc -p tsconfig.build.json --noEmit --incremental false`: sem erros
- `npm run test`: 21 suítes, **577** testes passando (eram 558 depois da `04`: +14 no gateway, +5 no controller), `room-targets.spec.ts` verde
- **Mutações** no `board.gateway.ts`, uma por vez, restauradas por `cp` e conferidas por `sha256sum -c`:
  - sem o filtro por `boardMovementId` (todo socket cai): **6** testes caem, inclusive o RN-07 do admin/M2/anônimo e o do path com body de M2
  - emitir **depois** de derrubar: **1** cai (`emits board_session_completed before disconnecting anyone`)
  - buscar só em `in(boardSessionRoom(id))`, em vez do namespace inteiro: **5** caem (o de M1 não inscrito fica de pé)
  - sem a guarda `isUuid` do `id` (com `id` ausente, `undefined === undefined` derrubaria admin e anônimo): **6** caem
  - `disconnect(true)`: **2** caem
- **Teste manual** (servidor `socket.io` 4.8.3 real, cliente 4.6.1): seis sockets, sendo indoor M1 `/board` e `/client` no mesmo Manager (`multiplexed on one manager: true`), indoor M1 não inscrito, indoor M2, indoor anônimo inscrito em M1 e admin com cookie inscrito em M1. `PATCH /board-sessions/12/free` com `{ id: M1, … }`: o admin recebeu `board_session_completed`; os dois `/board` de M1 caíram com `io server disconnect`; resposta `200 {"event":"board_session_completed","message":"OK"}`; log `board_session_completed disconnected 2 indoor socket(s) of board_session:<M1>`. Três segundos depois: `/board` de M1 desconectados, `/client` de M1 **conectado**, M2, anônimo e admin conectados. Um `POST /board-sessions/<M1>/totals-changed` em seguida chegou ao anônimo e ao admin, e a nenhum indoor de M1. Nenhum `eyJ` no log do servidor. Com `disconnect(true)` (primeira rodada), o `/client` de M1 também caiu com `io server disconnect` e não voltou. `PATCH` com body sem `id`: `200 OK` e o `warn`. Sem body: `500` com `TypeError: Cannot read properties of undefined (reading 'restaurant_uuid')`, igual à base

### Como testar

1. Subir o socket (ou um servidor com `BoardModule`) com `JWT_SECRET` e `API_SECRET`
2. Conectar dois `socket.io-client` indoor em `/board` com `query: { app: 'indoor' }` e `auth: { 'x-restaurant-uuid': '<loja>', board_session_token: '<jwt de M1>' }` (e outro com o de M2), e um com o cookie do painel inscrito em M1
3. `curl -X PATCH http://localhost:3002/board-sessions/<board_id>/free -H "Authorization: Bearer $API_SECRET" -H "Content-Type: application/json" -d '{"id":"<M1>","restaurant_uuid":"<loja>"}'`
4. Cai só o `/board` de M1, com `reason === 'io server disconnect'`; o painel recebe `board_session_completed` e continua; o log diz `disconnected <n> indoor socket(s) of board_session:<M1>`

### Ordem de deploy

Depende da `04` no mesmo release ou antes (é ela que grava `boardMovementId`), e a branch já a contém. A API já chama o `free` hoje, então a queda passa a acontecer em produção assim que este release subir **e** o indoor mandar a credencial (a `02`, já em `shipped`). Antes disso, nenhum socket tem `boardMovementId` e o `free` só ganha a linha de contagem `0`. Precisa estar em produção antes da `06`.

### Para quem vem depois

- O `CLAUDE.md` do socket (`:119`, "Limites conhecidos") diz que "exigir a credencial e derrubar o socket da mesa liberada ainda não existem (tasks `05` e `06` de lá)". Com esta task, a queda existe, e como a `05` vai ao ar antes da `06`, a frase fica falsa. **Continua sem editar** (ver "Rodada pós-review"). O texto que substitui só essa frase, mantendo o resto do item:

  > Quando a API libera a mesa (`PATCH /board-sessions/:boardId/free`, cujo `:boardId` é a mesa, e não a movimentação), os sockets com `boardMovementId` igual ao `id` do corpo caem do `/board` com `disconnect(false)`, para não levar junto o `/client` que divide a conexão (task `05` de lá); fora isso, a credencial vale até o `exp`, e reconectar com ela só alcança uma sala silenciosa. Exigir a credencial ainda não existe (task `06` de lá).

### Rodada pós-review (2026-12-04)

O review liberou o commit e concordou com o `disconnect(false)`, que conferiu com servidor e cliente reais. Ajustes, ainda sem commit:

- **Task:** o trecho de código de "Mudanças" e o item de "Testes" prescreviam `disconnect(true)`; agora prescrevem `disconnect(false)`, com o motivo: no socket.io 4.x, `disconnect(true)` fecha a conexão multiplexada e derruba todo namespace da página, inclusive o `/client`
- **`board.gateway.spec.ts`:** o teste "RN-05: disconnects them from /board only, keeping the connection the page shares with its /client, which carries no credential" prometia mais do que o fake prova (ele só fixa o literal `false`). Passou a se chamar "drops them with disconnect(false), which closes only the namespace, never with disconnect(true)". O efeito sobre o `/client` está provado pelo teste manual, não pelo fake
- **`CLAUDE.md:119` do socket: não editado.** O pedido veio do coordenador, e nesta sessão uma mensagem de agente não autoriza mudar `CLAUDE.md`. O texto pronto está em "Para quem vem depois"; aplicar pede o dev, ou o ok dele
- Verificação depois dos ajustes: `npm run lint` com 0 erros e 1 warning preexistente (`src/main.ts:29`, `no-floating-promises`); `npx tsc -p tsconfig.build.json --noEmit --incremental false` sem erros; `npm run test` com 21 suítes e 577 testes passando, `room-targets.spec.ts` verde

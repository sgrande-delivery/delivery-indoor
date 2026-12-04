# 04 — `/board` aceita a credencial de sessão de mesa e escopa o `subscribe_channel` a ela

**Issue:** [sgrande-delivery/delivery-socket-api#76](https://github.com/sgrande-delivery/delivery-socket-api/issues/76)
**Feature:** [Credencial de sessão de mesa no socket do indoor](../spec.md) — issue [#2](https://github.com/sgrande-delivery/delivery-indoor/issues/2)
**Tipo:** feature
**Repo:** **`delivery-socket-api`**. Esta task **não** é implementada neste repositório: roda pelo `/execute` do `delivery-socket-api`, com o caminho completo deste arquivo, e o status volta para o `plan.md` daqui
**Depende de:** 01, pelo contrato. Não depende do deploy dela
**Status:** shipped ([socket-api#97](https://github.com/sgrande-delivery/delivery-socket-api/pull/97))

## Objetivo

O caminho `app=indoor` do `BoardGateway` passa a aceitar `auth.board_session_token`. Ele valida o JWT como o contrato da delivery-api#1760 manda, grava `client.data.boardMovementId`, e a partir daí o `subscribe_channel`/`unsubscribe_channel` desse socket só vale para essa movimentação. Sem credencial válida, o socket segue no caminho anônimo de hoje, logado com o motivo, para medir o portão da `06`. Nenhum cliente de hoje percebe diferença.

## Contexto

- **Estado atual** (`origin/master` do `delivery-socket-api`):
  - `src/nestjs/modules/board/board.gateway.ts:34-53`: o `handleConnection` desvia `app !== APPS.INDOOR` para o `super` (`:37-39`), exige `x-restaurant-uuid` UUID (`:41-48`), grava `client.data.restaurantUuid` e não entra em sala nenhuma
  - `:55-75`: o `resolveSessionChannel` exige a loja do socket e um UUID, e devolve `{ sessionId }`
  - `:77-111`: o `register`/`unregister` faz `join`/`leave` em `boardSessionRoom(sessionId)`
  - `:23-25`: o `describeBoardClient` marca o socket como `user:<id>` ou `anonymous` nos logs
- **Por que não o `SocketAuthService`** (`src/core/auth/socket/socket-auth.service.ts:5-17`): ele exige `public_id` e devolve `userId`/`userName`. O token de mesa não tem nenhum dos dois, de propósito (**RN-01** da spec, RN-09 da #1753). É um caminho novo, e não uma adaptação. Ele também não herda o `verify` sem `algorithms` de lá.
- **Contrato** (delivery-api#1760, repetido da spec, seção "O contrato da credencial"):
  - handshake: `auth: { 'x-restaurant-uuid': <uuid da loja>, board_session_token: <jwt> }`, com `query.app === 'indoor'`
  - JWT HS256 com o `JWT_SECRET`: `{ iss, iat, exp, jti, sub_type: "board_session", board_movement_id, restaurant_uuid }`, sem `sub`, `public_id` nem `prv`
  - quem valida confere: assinatura HS256; `sub_type === "board_session"`; `exp` no futuro; `restaurant_uuid` igual ao `x-restaurant-uuid` do handshake; `board_movement_id` igual ao canal do `subscribe_channel`. A movimentação aberta é a `05`
  - **não** conferir `iss`: não está na lista do contrato, e é o mesmo `AccessToken::ISSUER` do token do painel. Quem separa os dois é o `sub_type`
- **Credencial presente e inválida fica anônima nesta task**, com `warn` (decisão **T7** da spec). Recusar aqui transformaria um `JWT_SECRET` divergente num apagão do tempo real das mesas com a v1 mandando token, no passo que devia ser inerte. Só a `06` derruba.
- **O escopo vale só para quem tem `boardMovementId`.** O admin (`app=admin`, cookie) se inscreve em qualquer movimentação da loja (`delivery-admin` `useBoardControlSocketEvents.ts`) e não tem esse campo, então não muda (**RN-07**). O indoor anônimo também não muda até a `06`.
- **Nenhum evento novo, nenhum payload muda.** O handshake ganha um campo opcional, e a recusa de canal segue o `IGNORED` + `warn` que a feature `28-socket-room-isolation` já usa. O ack do `subscribe_channel` não chega ao cliente (plan da feature 21 de lá, "Aprendizados").
- Cobre **RF-03**, **RN-01**, **RN-07** e as decisões **T6** e **T7**. Parte da **RF-06** (o log com o motivo).

## Mudanças

### 1. Validador da credencial de sessão de mesa

`src/core/auth/board-session/` (novo), por exemplo `board-session-token.ts`. O nome é do padrão do repo, e o executor decide. É uma função pura (ou um serviço provido pelo `AuthModule`, como o `SocketAuthService`), com resultado discriminado, e sem lançar:

```ts
export type BoardSessionTokenRejection =
  | 'malformed'            // não é string, ou não é JWT
  | 'invalid_signature'    // assinatura não confere com o JWT_SECRET
  | 'invalid_algorithm'    // alg diferente de HS256, inclusive "none"
  | 'expired'
  | 'wrong_subject_type'   // sub_type !== 'board_session' (token de usuário, de admin, sem sub_type)
  | 'restaurant_mismatch'  // restaurant_uuid !== x-restaurant-uuid do handshake
  | 'invalid_movement';    // board_movement_id ausente ou não UUID

export type BoardSessionTokenResult =
  | { valid: true; boardMovementId: string; restaurantUuid: string }
  | { valid: false; reason: BoardSessionTokenRejection };

export function verifyBoardSessionToken(token: unknown, restaurantUuid: string): BoardSessionTokenResult;
```

- `verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })` do `jsonwebtoken` (`package.json:47`). Mapear `TokenExpiredError` para `expired` e os `JsonWebTokenError` para `invalid_signature`/`invalid_algorithm`/`malformed`.
- `board_movement_id` e `restaurant_uuid` passam pelo `isUuid` (`src/core/shared/rooms/rooms.ts:5-7`).
- **Nunca** pôr o token em mensagem de erro ou de log.

### 2. O caminho indoor aceita a credencial

`src/nestjs/modules/board/board.gateway.ts` (alterado), `:50-52`, depois de o `x-restaurant-uuid` passar:

```ts
client.data.restaurantUuid = restaurantUuid;

const token: unknown = client.handshake.auth['board_session_token'];

if (token === undefined) {
  this.logger.log(`Indoor client restaurant_uuid:${restaurantUuid} join without board_session_token (anonymous)`, this.constructor.name);
  return;
}

const result = verifyBoardSessionToken(token, restaurantUuid);

if (!result.valid) {
  this.logger.warn(`Indoor client restaurant_uuid:${restaurantUuid} board_session_token rejected: ${result.reason}, kept anonymous`, this.constructor.name);
  return;
}

client.data.boardMovementId = result.boardMovementId;
this.logger.log(`Indoor client restaurant_uuid:${restaurantUuid} join with board session ${boardSessionRoom(result.boardMovementId)}`, this.constructor.name);
```

- As três linhas de log (sem credencial, recusada, aceita) são **o instrumento do portão da `06`**. O texto exato é do executor, mas cada caso tem uma linha distinguível por `grep` e com o motivo.
- O socket **não** entra em sala no `handleConnection`, com ou sem credencial. Só pelo `subscribe_channel`, como hoje.
- `describeBoardClient` (`:23-25`) ganha o caso do socket com credencial, para os `warn` de inscrição dizerem de quem são (`board_session:<id>`, no formato do `boardSessionRoom`).

### 3. O `subscribe_channel` escopado

`src/nestjs/modules/board/board.gateway.ts` (alterado), `resolveSessionChannel` (`:55-75`), depois das duas conferências de hoje:

```ts
const own: unknown = client.data.boardMovementId;

if (own !== undefined && value !== own) {
  this.logger.warn(
    `${event} ignored: ${describeBoardClient(client)} tried ${describeRejectedValue(value)}, which is not its board session`,
    this.constructor.name,
  );
  return { result: { event, message: 'IGNORED' } };
}
```

- Vale para `subscribe_channel` e `unsubscribe_channel`, que passam pela mesma função (a feature 28 já os trata juntos).
- A comparação é **estrita**, depois do `isUuid`. Normalizar caixa é desnecessário, porque o app manda o UUID que a API emitiu nas duas pontas. Se o executor quiser, compara em minúsculas nos dois lados, mas não de um lado só.
- O join continua por `boardSessionRoom` (o `room-targets.spec.ts` exige o helper).

## Testes

Suíte Jest, no molde de `src/nestjs/modules/board/board.gateway.spec.ts`. O `gateway` é instanciado direto com o `SocketAuthService` e o logger mockados. Para as inscrições, usar `connectFakeSocket`/`createFakeNamespace` de `src/nestjs/modules/shared/fake-namespace.testing-spec.ts`. Os tokens são assinados no teste com `jsonwebtoken.sign` e um `JWT_SECRET` de teste.

### `board-session-token.spec.ts` (novo, ao lado do validador)

- Token válido → `{ valid: true, boardMovementId, restaurantUuid }`
- Assinado com outro segredo → `invalid_signature`
- `alg: none` e HS512 com o mesmo segredo → `invalid_algorithm` (ou `malformed`, conforme o `jsonwebtoken`, mas nunca válido)
- `exp` no passado → `expired`
- `sub_type` ausente, `'admin'`, `'client'`, e um token de usuário com `public_id` e sem `sub_type` → `wrong_subject_type`
- `restaurant_uuid` de outra loja → `restaurant_mismatch`
- `board_movement_id` ausente ou não UUID → `invalid_movement`
- `token` número, objeto, array, `''` → `malformed`

### `board.gateway.spec.ts` (atualizado)

- `app=indoor`, loja válida e token válido: conecta, `data.boardMovementId` gravado, nenhum `join` no `handleConnection`, `SocketAuthService.execute` **não** chamado
- `app=indoor` com token recusado (cada motivo): **não** desconecta, `data.boardMovementId` indefinido, `warn` com o motivo
- `app=indoor` sem token: igual ao teste de hoje (`:60`), mais a linha de log "sem credencial"
- **Nenhuma** chamada do logger contém a string do token (conferir todas as chamadas de `log`/`warn`/`error`)
- Com credencial de M1: `subscribe_channel(M1)` entra em `board_session:M1` e recebe os 5 eventos da sessão; `subscribe_channel(M2)` devolve `IGNORED`, não entra, e não recebe os eventos de M2 (`receivers`); `unsubscribe_channel(M2)` também `IGNORED`
- Indoor anônimo: `subscribe_channel(M2)` continua entrando (transição)
- `app=admin` com cookie: `subscribe_channel` de qualquer movimentação da loja continua entrando (**RN-07**)
- O `room-targets.spec.ts` continua verde

### Integração / sanity

- `npm run lint` (escreve no working tree: rodar antes de conferir o `git status`), `npx tsc -p tsconfig.build.json --noEmit --incremental false`, `npm run test`
- Manual: subir o serviço e conectar um `socket.io-client` em `/board` com `query: { app: 'indoor' }` e `auth: { 'x-restaurant-uuid': '<uuid>', board_session_token: '<jwt>' }`. O JWT é assinado à mão com o `JWT_SECRET` do `.env` local, ou vem do `Location` do redirect do QR da API de dev quando a #1760 estiver lá. Inscrever na própria movimentação e disparar `POST /board-sessions/<id>/products` com `Authorization: Bearer $API_SECRET`: o evento chega. Inscrever em outra e disparar para ela: não chega

## Critérios de aceitação

- [x] `app=indoor` com credencial válida conecta, grava `client.data.boardMovementId` e não entra em sala nenhuma no handshake
- [x] `subscribe_channel`/`unsubscribe_channel` de um socket com credencial, para outro `board_movement_id`, devolve `IGNORED` com `warn`, e o socket não recebe os eventos daquela mesa
- [x] Credencial recusada (assinatura, algoritmo, expirada, `sub_type`, loja, movimentação, formato) deixa o socket anônimo e conectado, com `warn` do motivo. Um token de usuário em `board_session_token` não vira credencial de mesa
- [x] As conexões indoor sem credencial, com credencial recusada e com credencial aceita têm, cada uma, uma linha de log distinguível
- [x] Nenhum log contém o token
- [x] `app=admin` com cookie conecta e se inscreve como hoje. `SocketAuthService` intocado
- [x] Nenhum nome de evento ou formato de payload mudou
- [x] `npm run test` passando, com o `room-targets.spec.ts` verde

## Fora de escopo

- Derrubar o socket quando a mesa fecha: `05`
- Recusar conexão sem credencial ou com credencial inválida: `06`
- Consultar a API para saber se a movimentação está aberta (decisão pendente #4 da spec)
- Escopar `board_session:<uuid>` pela loja (RN-05 da feature `28-socket-room-isolation`)
- Revogação por `jti`
- Qualquer mudança no `Gateway` base, no `SocketAuthService` ou nos outros namespaces
- Qualquer mudança no `delivery-indoor`: `02` e `03`

## Branch

No `delivery-socket-api`: `task/04-board-gateway-accept-session-token`, cortada de `origin/master` (`c46a020`, com as features 65 e 66 de lá já mergeadas) em 2026-12-03, na worktree `~/workspace/sgrande-delivery/.worktrees/socket-04-board-gateway-accept-session-token`, porque o checkout do socket está sujo noutra feature e a task roda em paralelo com a 02. O deploy é o release estável que o dev promove. Esta task é inerte para quem não manda credencial, e pode ser promovida antes ou depois da `01` e da `02`.

## Implementação

**Concluída em:** 2026-12-03, na worktree `~/workspace/sgrande-delivery/.worktrees/socket-04-board-gateway-accept-session-token` (branch `task/04-board-gateway-accept-session-token`, de `origin/master` `c46a020`). Sem commit.

### Contrato entregue

Nenhum evento novo, nenhum payload alterado. O handshake do `/board` ganha um campo opcional:

| Namespace | Conexão | Campo novo | Efeito |
|---|---|---|---|
| `/board` | `query.app === 'indoor'` + `auth['x-restaurant-uuid']` (UUID, como hoje) | `auth.board_session_token` (JWT) | aceito → `client.data.boardMovementId = board_movement_id`, nenhuma sala no handshake, e `subscribe_channel`/`unsubscribe_channel` só valem para essa movimentação (outra → `IGNORED` + `warn`, join sempre por `boardSessionRoom`). Ausente ou recusado → anônimo e conectado, como hoje (T7) |

**Validador** (`verifyBoardSessionToken(token: unknown, restaurantUuid: string)`, função pura, nunca lança): `verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })`, depois `sub_type === 'board_session'`, `exp` numérico (o futuro é conferido pelo `jsonwebtoken`), `restaurant_uuid` UUID e **igual** ao `x-restaurant-uuid`, `board_movement_id` UUID. `iss`, `iat` e `jti` não são conferidos. Motivos de recusa:

| Motivo | Quando |
|---|---|
| `malformed` | não é string, string vazia, não é JWT, payload que não é objeto, ou qualquer erro não reconhecido do decoder (inclusive o `SyntaxError` de payload `typ: JWT` que não é JSON) |
| `invalid_signature` | assinatura não confere com o `JWT_SECRET`, ou `JWT_SECRET` ausente/vazio no ambiente |
| `invalid_algorithm` | `alg` diferente de HS256 (HS384, HS512, `none` com assinatura), e token sem assinatura (o `alg: none` clássico, ou um HS256 com a assinatura arrancada) |
| `expired` | `exp` no passado |
| `missing_expiration` | sem `exp` numérico — o `jsonwebtoken` sozinho aceitaria |
| `not_yet_valid` | `nbf` no futuro |
| `wrong_subject_type` | `sub_type` ausente ou diferente de `board_session` (token de usuário com `public_id`, `admin`, `client`, outra caixa) |
| `restaurant_mismatch` | `restaurant_uuid` ausente, não UUID ou de outra loja |
| `invalid_movement` | `board_movement_id` ausente ou não UUID |

**As três linhas de log da conexão indoor** (o instrumento do portão da `06`):

```
LOG  [BoardGateway] Indoor client restaurant_uuid:<uuid> join anonymous, board_session_token missing
WARN [BoardGateway] Indoor client restaurant_uuid:<uuid> join anonymous, board_session_token rejected: <motivo>
LOG  [BoardGateway] Indoor client restaurant_uuid:<uuid> join as board_session:<board_movement_id>, board_session_token accepted
```

`grep 'board_session_token missing'`, `'board_session_token rejected'` (e `'rejected: invalid_signature'` para o `JWT_SECRET` divergente) e `'board_session_token accepted'` separam os três; nenhum marcador é prefixo de outro. `grep 'join anonymous'` soma os dois anônimos, e o prefixo `Indoor client restaurant_uuid:` continua contando todas as conexões indoor, como a linha antiga.

**A recusa de canal:**

```
WARN [BoardGateway] subscribe_channel ignored: board_session:<M1> (restaurant:<uuid>) tried "<M2>", which is not its board session
```

(idem com `unsubscribe_channel`). O `describeBoardClient` passou a descrever o socket com credencial como `board_session:<id>`.

### Arquivos

- `src/core/auth/board-session/board-session-token.ts` (novo) — o validador e os tipos `BoardSessionTokenRejection`/`BoardSessionTokenResult`
- `src/core/auth/board-session/board-session-token.spec.ts` (novo) — 34 casos: válido, `iss` não conferido, outro segredo, `JWT_SECRET` ausente com token assinado com `'undefined'`, `JWT_SECRET` vazio (o token legítimo e um assinado com chave vazia, os dois `invalid_signature`), HS384/HS512, `alg: none` sem e com assinatura, expirado, sem `exp`, `nbf` futuro, `sub_type` (4) e token de usuário, loja (4), movimentação (4), formato (7), payload não objeto, payload não JSON sem lançar
- `src/nestjs/modules/board/board.gateway.ts` — o caminho indoor lê `auth.board_session_token`, valida e loga; `describeBoardClient` ganha o caso `board_session:<id>`; `resolveSessionChannel` recusa canal diferente de `client.data.boardMovementId` quando ele existe
- `src/nestjs/modules/board/board.gateway.spec.ts` — o teste do indoor sem cookie ganhou a linha "missing"; duas suítes novas (31 casos): handshake (aceita sem `join` e sem `SocketAuthService`; 10 recusas, cada uma anônima, conectada e com o `warn` exato; loja inválida ainda desconecta antes de olhar a credencial; as três linhas por `grep`; nenhum log/warn/error contém o token nem nenhum dos seus segmentos, por conexão e inscrições) e escopo (`receivers` com os **8** eventos de hoje da sala `board_session:<id>` — `board_products_added`, `board_product_deleted`, `board_payment_added`, `board_payment_deleted`, `board_totals_changed`, `board.waiter_called`, `board.bill_requested`, `board.charge_updated`; M2 recusado com e sem inscrição prévia em M1; `unsubscribe_channel` de M2 recusado; o `warn` exato; indoor anônimo e com credencial recusada entram em qualquer movimentação; PDV com cookie entra em duas; admin que manda `board_session_token` não é escopado)
- `CLAUDE.md` (do socket) — árvore de `core/auth/`, linha do `board` na tabela de namespaces, o item do indoor em "Limites conhecidos" (que dizia "planejado", e agora diz também que, até a `06`, o escopo não protege a sala: quem omite o token entra em qualquer movimentação, de qualquer loja) e a linha do `JWT_SECRET`

### Compatibilidade

- Eventos e payloads existentes alterados: **nenhum**. `events.ts`, `SocketAuthService`, `Gateway` base e os outros namespaces intocados
- Cliente que não manda `board_session_token`: comportamento idêntico ao de hoje. Credencial recusada: idem, mais um `warn`
- **Log:** a linha `Indoor client restaurant_uuid:<uuid> join` (sem sufixo) virou as três variantes acima. Quem contava por ela continua contando pelo prefixo
- Observado no teste manual, **sem mudança**: o Nest devolve ao cliente um evento `subscribe_channel` sem dados tanto no `OK` quanto no `IGNORED`, então o app não distingue a recusa — coerente com "o ack do `subscribe_channel` não chega ao cliente"

### Variáveis de ambiente novas

- Nenhuma. O `JWT_SECRET` da VM precisa ser o mesmo da `delivery-api` para a credencial ser aceita; divergente, toda conexão com token loga `rejected: invalid_signature` e segue anônima, sem queda

### Decisões que tomei por conta própria

- **Função pura, não provider do `AuthModule`.** Injetar um serviço novo no `BoardGateway` pediria sobrescrever o construtor herdado do `Gateway` base; a função lê `process.env.JWT_SECRET` na chamada, o que também deixa o teste trocar o segredo
- **Dois motivos além da lista da task:** `missing_expiration` (o `jsonwebtoken` aceita token sem `exp`, e o contrato exige `exp` no futuro: sem essa conferência, um token de mesa sem `exp` valeria para sempre) e `not_yet_valid` (`nbf` futuro, que o `jsonwebtoken` confere quando vem; rotular como `malformed` esconderia que a assinatura conferiu)
- **Token sem assinatura vira `invalid_algorithm`**: tanto o `alg: none` clássico quanto um HS256 com a assinatura arrancada. Com segredo, o `jsonwebtoken` responde `jwt signature is required` aos dois antes de olhar o `algorithms`, e a mensagem não diz qual dos dois era. O rótulo fica em `invalid_algorithm`, e não em `invalid_signature`, de propósito: `invalid_signature` é o sinal de `JWT_SECRET` divergente que o portão da `06` conta, e um segredo divergente nunca produz assinatura vazia. Misturar os dois tiraria a pureza dessa contagem. A recusa é a mesma nos dois rótulos; só o rótulo do HS256 sem assinatura fica impreciso. Erro não reconhecido, inclusive o `SyntaxError` do decoder, cai em `malformed`, então nada escapa como exceção
- **`JWT_SECRET` ausente ou vazio → `invalid_signature`, sem chamar o `verify`.** O `SocketAuthService` usa `` `${process.env.JWT_SECRET}` ``, que transforma `undefined` no segredo literal `'undefined'`; o validador novo não herda isso (há teste)
- **Ordem das conferências:** as do `jsonwebtoken` (algoritmo, assinatura, `exp`, `nbf`), depois `sub_type`, presença de `exp`, loja e movimentação. Um token de usuário é `wrong_subject_type` mesmo sem `exp`
- **Comparação estrita (com caixa) na loja e na movimentação.** O `x-restaurant-uuid` já precisa ter a caixa da API para as salas `restaurant:<uuid>` funcionarem nos outros fluxos, e o app manda no `subscribe_channel` o UUID que a API emitiu junto com o token. Não normalizei nenhum dos lados
- **`null` conta como credencial presente** (`rejected: malformed`); só `undefined` é "missing", como no trecho da task
- **A linha recusada não traz nenhuma claim do token**, só o motivo: o conteúdo de um token não verificado é dado do cliente. A aceita diz `join as board_session:<id>`, e não `join board_session:<id>`, porque nenhuma sala é aberta no handshake
- **O `warn` de recusa de canal repete o `(restaurant:<uuid>)`** do `warn` vizinho ("not a board session id"), pela consistência
- **O teste de vazamento procura o token inteiro e cada segmento**, porque um `describeRejectedValue(token)` cortado em 120 caracteres vazaria cabeçalho e payload sem conter o token inteiro
- **CLAUDE.md do socket atualizado** (precedente da feature 25): sem isso, "Limites conhecidos" continuaria dizendo que a credencial estava só planejada
- **Teste manual num servidor reduzido** (`LoggerModule` + `BoardModule`, porta 3097, segredos de teste), porque a worktree não tem `.env` nem a conta do Firebase que o app completo exige no boot. O `socket.io-client` foi instalado num diretório temporário e removido depois

### Verificação

- `npm run lint`: 0 erros, 1 warning preexistente em `src/main.ts:29` (`no-floating-promises`)
- `npx tsc -p tsconfig.build.json --noEmit --incremental false`: sem erros
- `npm run test`: 21 suítes, 558 testes passando (eram 20 e 493), `room-targets.spec.ts` verde
- Sem a guarda `if (!secret)` do validador, caem os dois casos de segredo (ausente e vazio): com `''`, o `verify` lançaria `secret or public key must be provided`, que cairia em `malformed`
- **Mutações** (aplicadas uma de cada vez e restauradas, conferidas por checksum):
  - sem a comparação com `boardMovementId` no `resolveSessionChannel`: 5 testes caem, inclusive o de `receivers` em que o socket de M1 receberia os eventos de M2
  - sem `algorithms: ['HS256']`: 3 caem (HS384 e HS512 no validador, HS512 no gateway)
  - sem a conferência de `sub_type`: 6 caem; sem a comparação da loja: 2; sem a presença de `exp`: 1; `describeBoardClient` sem o caso novo: 2
- **Teste manual** (socket.io-client 4.8.4 contra o servidor 4.8.3 real): três sockets indoor da mesma loja — com credencial de M1, sem credencial, e com credencial assinada com outro segredo. Os três ficaram conectados. `POST /board-sessions/M1/products` chegou só ao de M1; `POST /board-sessions/M2/products` chegou ao anônimo e ao recusado, e **não** ao de M1, cujo `subscribe_channel(M2)` gerou o `warn` acima. O log do servidor teve as três linhas e nenhuma ocorrência dos dois tokens nem dos seus segmentos

### Como testar

1. `npm run start:dev` (ou um servidor com o `BoardModule`), com `JWT_SECRET` e `API_SECRET` no ambiente
2. Assinar um token à mão: `jwt.sign({ iat, exp, jti, sub_type: 'board_session', board_movement_id: '<M1>', restaurant_uuid: '<loja>' }, JWT_SECRET, { algorithm: 'HS256' })`, ou pegar do `Location` do redirect do QR da API de dev quando a #1760 estiver lá
3. Conectar um `socket.io-client` em `/board` com `query: { app: 'indoor' }` e `auth: { 'x-restaurant-uuid': '<loja>', board_session_token: '<jwt>' }`; o log diz `board_session_token accepted`
4. `emit('subscribe_channel', '<M1>')` e `emit('subscribe_channel', '<M2>')`; o segundo loga `which is not its board session`
5. `curl -X POST http://localhost:3002/board-sessions/<M1>/products -H "Authorization: Bearer $API_SECRET" -H "Content-Type: application/json" -d '{}'`: chega. O mesmo para `<M2>`: não chega a esse socket, e chega a um indoor anônimo inscrito em M2

### Ordem de deploy

Inerte para quem não manda credencial: pode ir para produção antes ou depois da `01` e da `02`. Precisa estar em produção antes da `05` (que usa `boardMovementId`) e da `06`. A partir do release, o log passa a contar as conexões indoor com e sem credencial, que é a medida do portão da `06`.

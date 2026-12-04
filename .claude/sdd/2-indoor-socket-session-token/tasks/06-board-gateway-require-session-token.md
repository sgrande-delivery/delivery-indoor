# 06 — `/board` exige a credencial de sessão de mesa e remove o caminho anônimo

**Issue:** [sgrande-delivery/delivery-socket-api#78](https://github.com/sgrande-delivery/delivery-socket-api/issues/78)
**Feature:** [Credencial de sessão de mesa no socket do indoor](../spec.md) — issue [#2](https://github.com/sgrande-delivery/delivery-indoor/issues/2)
**Tipo:** feature
**Repo:** **`delivery-socket-api`**. Esta task **não** é implementada neste repositório: roda pelo `/execute` do `delivery-socket-api`, com o caminho completo deste arquivo, e o status volta para o `plan.md` daqui
**Depende de:** 05, e o **portão** abaixo para promover o release (a `01` e a `02` em produção)
**Status:** shipped em rascunho ([socket-api#99](https://github.com/sgrande-delivery/delivery-socket-api/pull/99)); o merge e o release esperam o portão

## Objetivo

Último passo da ordem de deploy. O caminho anônimo do indoor no `/board`, aberto pela [socket-api#18](https://github.com/sgrande-delivery/delivery-socket-api/issues/18) (feature `01` daqui), sai. Conexão `app=indoor` sem credencial de sessão de mesa válida é desconectada, e quem a tem segue como na `04`. É aqui, e não antes, que o UUID da movimentação deixa de bastar para acompanhar a conta em tempo real.

## Contexto

- **Estado depois da `04`:** o caminho indoor do `handleConnection` (`src/nestjs/modules/board/board.gateway.ts:34-53` hoje, mais o que a `04` acrescentou) tem três saídas: sem credencial (anônimo, log), credencial recusada (anônimo, `warn` com o motivo) e credencial aceita (`data.boardMovementId`). Esta task fecha as duas primeiras.
- **Por que o portão.** O app em produção é a `master` do indoor, em todas as lojas. Se ela não estiver mandando a credencial, a conta de toda mesa congela no deploy desta task (**RN-06**, **RN-09**). E toda aba reconecta no restart do deploy, então quem estiver sem credencial cai na hora, e não aos poucos.
- **Quem cai mesmo com tudo certo** (**RN-10**): quem abriu um link `?session=` compartilhado sem ler o QR, uma aba carregada antes do deploy da `02` e ainda aberta, e uma aba sem storage depois de reload. Essas pessoas veem a conta pelo REST, que continua anônimo, mas ela não atualiza sozinha. É o efeito pretendido, e o dev aprova o corte sabendo do tamanho.
- **O `delivery-admin` não muda** (**RN-07**): `app !== 'indoor'` continua indo para o `super.handleConnection` (`:37-39`).
- Cobre **RF-02** e **RN-06**, e a decisão pendente #7 da spec (portão), com o default.

### Portão antes de promover o release

O `/ship` de lá cria o pré-release. **O dev só promove** (`deploy.yml` em `release: [released]`) quando todos os itens abaixo estiverem cumpridos e registrados aqui, na seção `## Implementação`:

1. A [delivery-api#1760](https://github.com/sgrande-delivery/delivery-api/issues/1760) em produção: o `Location` do redirect do QR traz `#board_session_token=`.
2. A [delivery-indoor#51](https://github.com/sgrande-delivery/delivery-indoor/issues/51) (`02`, v1) mergeada na `master` do indoor, e portanto em todos os projetos da Vercel, **há pelo menos 24 h** depois do mais recente entre ela e a #1760. É o teto do token, para drenar as abas abertas antes.
3. A contagem, nas últimas 24 h de log de produção do socket, das três linhas da `04` (indoor sem credencial, recusada por motivo, aceita), levada ao dev. Recusa por `invalid_signature` em volume é `JWT_SECRET` divergente entre API e socket, e **bloqueia** o corte até ser resolvida.
4. Se a `feat/indoor-v2` já tiver ido para a `master`: ela carrega a [delivery-indoor#52](https://github.com/sgrande-delivery/delivery-indoor/issues/52) (`03`). Se não tiver ido, nada a fazer aqui: a #52 bloqueia o corte da v2, e não esta task.
5. Aprovação do dev, com os números do item 3.

**Volta atrás:** o `rollback.yml` (manual) para a tag anterior devolve o caminho anônimo. Ele é o plano B se o item 3 tiver enganado.

## Mudanças

### 1. O indoor sem credencial válida é desconectado

`src/nestjs/modules/board/board.gateway.ts` (alterado), caminho `app=indoor` do `handleConnection`:

- sem `board_session_token`: `warn` (`Indoor client without board_session_token, disconnecting`) e `client.disconnect()`
- credencial recusada: `warn` com o motivo do validador da `04` e `client.disconnect()`
- credencial aceita: igual à `04`
- o `x-restaurant-uuid` inválido continua desconectando antes de tudo (`:41-48`)

O `client.data.restaurantUuid` continua sendo gravado para o socket aceito.

### 2. Sobra do anônimo

- `describeBoardClient` (`:23-25`): o socket do `/board` passa a ser sempre `user:<id>` ou `board_session:<id>`. O marcador `anonymous` sai, ou fica só como defesa, a critério do executor, desde que nenhum teste dependa dele.
- `resolveSessionChannel` (`:55-75`): o "`own !== undefined`" da `04` vira a regra para todo socket indoor, porque nenhum chega sem `boardMovementId`. O admin continua sem escopo.

### 3. Testes que afirmavam o anônimo

`src/nestjs/modules/board/board.gateway.spec.ts` (alterado). Os casos que garantiam a entrada sem credencial invertem:

- `:60`, "should let an indoor client in without any cookie and without joining any room": passa a exigir `disconnect` sem token, e a entrada com token
- `:338` (M6) e `:369` ("logs the anonymous marker…"): reescritos para o socket com credencial
- os casos de "credencial recusada fica anônima" da `04` viram "credencial recusada desconecta"

### 4. Documentação do repo

`CLAUDE.md` do `delivery-socket-api` (alterado):

- tabela "Namespaces", linha `board`: a conexão passa de "cookie; **ou anônima** com `query.app=indoor` + `x-restaurant-uuid`" para "cookie; ou credencial de sessão de mesa (`auth.board_session_token`) com `query.app=indoor` + `x-restaurant-uuid`". A coluna de rooms do indoor diz "nenhuma; `board_session:<uuid>` só a da credencial"
- "Autenticação", passo 4: o indoor do `BoardGateway` sai da lista de caminhos anônimos
- "Limites conhecidos": o item "`ClientGateway` e o caminho `indoor` do `BoardGateway` são anônimos por desenho…" e o trecho "o id (o UUID da movimentação…) é a única credencial" passam a dizer que, no `board`, o indoor só entra na sessão da própria credencial, e o admin na da loja que declara. O link para a feature `2-indoor-socket-session-token` aponta para o `delivery-indoor` (o `CLAUDE.md` de lá ainda o chama de `delivery-board`)

## Testes

Suíte Jest, no molde do `board.gateway.spec.ts`:

- `app=indoor` sem `board_session_token` → `disconnect`, `warn`, nenhum `join`
- `app=indoor` com credencial recusada (cada motivo da `04`) → `disconnect` com `warn` do motivo
- `app=indoor` com credencial válida → conecta. Inscrição na própria movimentação entra, e em outra fica `IGNORED`
- `app=admin` sem cookie → `disconnect`, como hoje. `app=admin` com cookie → `user:` e `restaurant:`, e inscrição em qualquer movimentação
- `query.app` ausente, array, `'Indoor'`, `APPS.CLIENT` → caminho herdado com cookie, como hoje (os casos de `:128` e `:156` continuam valendo)
- nenhum log contém token. O `room-targets.spec.ts` continua verde

### Integração / sanity

- `npm run lint`, `npx tsc -p tsconfig.build.json --noEmit --incremental false`, `npm run test`
- Manual: `socket.io-client` indoor sem token cai com `reason === 'io server disconnect'`, e com token conecta e recebe a própria mesa. O painel de dev (`admin-dev.sgrande.delivery`) abre a gestão de mesas e acompanha uma mesa sem regressão
- Em produção, depois de promover: o indoor `master` de uma loja, aberto pelo QR, atualiza a conta ao lançar no PDV. Aberto por um link `?session=` sem fragmento, a conta carrega e não atualiza sozinha, e o console mostra `board_session_token=absent`

## Critérios de aceitação

- [ ] Os cinco itens do portão estão registrados, com data e números, antes da promoção do release (**pendente**, ver `## Implementação`)
- [x] `app=indoor` sem credencial, ou com credencial recusada, é desconectado, com `warn` do motivo e sem o token no log
- [x] `app=indoor` com credencial válida conecta e recebe só a própria mesa
- [x] `delivery-admin` conecta e opera no `/board` sem regressão (unitário e servidor reduzido; o painel de dev em `admin-dev.sgrande.delivery` não foi aberto)
- [x] Nenhum caminho do `BoardGateway` aceita indoor sem `data.boardMovementId`
- [x] O `CLAUDE.md` do `delivery-socket-api` descreve o `/board` sem o caminho anônimo
- [x] `npm run test` passando

## Fora de escopo

- Mudar o `ClientGateway` (o `/client` continua anônimo por desenho) e os outros namespaces
- Exigir a credencial nas rotas HTTP da API
- Tela de "abra pelo QR" no indoor
- Qualquer mudança no `delivery-indoor`: `02` e `03`

## Branch

No `delivery-socket-api`: `task/06-board-gateway-require-session-token`, cortada de `origin/task/04-board-gateway-accept-session-token` (`c3c7e0c`) em 2026-12-04, em paralelo com a 05 (que mexe só no `free`), na worktree `~/workspace/sgrande-delivery/.worktrees/socket-06-board-gateway-require-session-token`. No ship, rebasear sobre a branch da 05. O PR vai como rascunho: o merge e o release esperam o portão.

## Implementação

**Concluída em:** 2026-12-04, na worktree `~/workspace/sgrande-delivery/.worktrees/socket-06-board-gateway-require-session-token` (branch `task/06-board-gateway-require-session-token`, de `origin/task/04-board-gateway-accept-session-token` `c3c7e0c`). O coordenador commitou a 06 em dois commits: `6cacc1b feat(board)…` e `cc269ba docs…`, este com uma correção dele no `CLAUDE.md:131`. Depois rebaseou sobre a `05`; ver "Rodada 2". O código de produção da 06 não toca o `free` (gateway e controller), que é da `05`.

**Previsão de rebase, corrigida.** A primeira previsão dizia que só o `board.gateway.spec.ts` conflitaria. Na prática, o rebase sobre a `05` (`076d288`) teve quatro pontos:
- **Conflito textual no `board.gateway.spec.ts`**, no M1: o `await emitAllStoreEvents()` da `05`, que tornou o `free` assíncrono, contra a reescrita da 06.
- **Mais um ponto no mesmo arquivo, sem conflito textual:** o `describe` do `free` da `05` usava o `connectIndoor` de dois argumentos, ou seja, um indoor anônimo.
- **`board.controller.spec.ts`: mesclou sem conflito textual e não compilava.** O `boardSessionToken` ficou declarado duas vezes (TS2393), o save/restore do `JWT_SECRET` ficou em dobro, e o `indoorAtSession` do fixture, que na 06 tem credencial, passou a cair no `free`.
- **Conflito no `CLAUDE.md`** no commit de docs (`cc269ba`).

### Portão: pendente

**Nenhum dos cinco itens está cumprido nem registrado.** O código está pronto, mas o merge e a promoção do release esperam:

1. delivery-api#1760 em produção, com `#board_session_token=` no `Location` do redirect do QR: **pendente de registro** (o `plan.md` diz `v3.22.0`, sem data aqui)
2. delivery-indoor#51 (`02`) na `master` há pelo menos 24 h depois do mais recente entre ela e a #1760: **pendente**
3. contagem das últimas 24 h de log de produção do socket, com as três linhas da `04`: **pendente**. É a release da `04` que produz essas linhas, então ela precisa estar em produção antes de a contagem existir. Os greps estão em "As linhas de log", abaixo
4. `feat/indoor-v2` na `master` com a #52 (`03`), se o corte da v2 já tiver acontecido: **pendente de conferência**
5. aprovação do dev, com os números do item 3: **pendente**. O pedido de aprovação precisa citar o efeito colateral aceito em "Contrato entregue": recusar o `/board` derruba o `/client` da mesma página por cerca de 0,5 a 1,5 s. Os números do item 3 dizem quantas páginas passam por isso, porque toda linha `board_session_token missing` (e, pelo mesmo caminho, `rejected`) é uma página que perde o `/client` por esse tempo

### Contrato entregue

Nenhum evento novo e nenhum payload alterado. O que muda é a conexão `query.app === 'indoor'` do `/board`:

| Handshake | Antes (`04`) | Agora |
|---|---|---|
| `x-restaurant-uuid` ausente ou inválido | `warn` + `disconnect` | igual (é a primeira conferência, antes da credencial) |
| sem `board_session_token` | anônimo e conectado, `log` | `warn` + `disconnect`, `client.data` vazio |
| `board_session_token` recusado (qualquer motivo do validador) | anônimo e conectado, `warn` | `warn` + `disconnect`, `client.data` vazio |
| `board_session_token` aceito | `restaurantUuid` + `boardMovementId`, nenhuma sala, `log` | igual |
| `query.app` diferente de `'indoor'` (`admin`, ausente, array, `'Indoor'`, `client`) | caminho herdado do cookie | igual, inclusive com um `board_session_token` válido no `auth` |

- **No cliente:** a recusa chega como `connect` seguido de `disconnect` com `reason === 'io server disconnect'`, e não como `connect_error`. Medido com `socket.io-client` 4.8.4 contra o servidor 4.8.3.
- **`subscribe_channel`/`unsubscribe_channel`:** todo socket `app=indoor` só entra e sai na sala `board_session:<uuid>` da própria credencial. Outra movimentação devolve `IGNORED` com `warn`, e um indoor sem `boardMovementId` não entra em sala nenhuma. O admin (`app=admin`, cookie) não é escopado.
- **Efeito colateral aceito pelo dev (2026-12-04): a recusa do `/board` derruba o `/client` da mesma página por cerca de 0,5 a 1,5 s.** Medido no review para quem entra sem credencial. A causa:
  - a v1 do indoor emite `subscribe_channel` antes de o `/board` conectar
  - o cliente descarrega o buffer ao receber o CONNECT
  - o pacote EVENT chega para um namespace que o servidor já removeu no `disconnect()` do handshake
  - o `Client.ondecoded` do servidor cai em `invalid state` e fecha a conexão engine.io inteira, que o `/board` e o `/client` compartilham

  A queda não vem do `disconnect()`, que já é o padrão `close = false`, e sim do pacote que chega depois dele.

  O `/client` reconecta sozinho e só perde os eventos de loja ou cozinha que abrirem nessa janela. Não há laço: o `/board` recusado não reconecta. Com token válido, ou na `04`, isso não acontece. A credencial recusada passa pelo mesmo `disconnect()` no handshake, então deve ter o mesmo efeito, mas esse caso não foi medido.

### As linhas de log da conexão indoor (texto final)

```
WARN [BoardGateway] Indoor client restaurant_uuid:<uuid> disconnecting, board_session_token missing
WARN [BoardGateway] Indoor client restaurant_uuid:<uuid> disconnecting, board_session_token rejected: <motivo>
LOG  [BoardGateway] Indoor client restaurant_uuid:<uuid> join as board_session:<board_movement_id>, board_session_token accepted
```

A linha da loja inválida, anterior a essas três, não mudou: `WARN [BoardGateway] Invalid x-restaurant-uuid, disconnecting indoor client: <motivo>`.

Como separar as linhas por `grep`:

- **Os três marcadores da `04` não mudaram:** `board_session_token missing`, `board_session_token rejected` (`rejected: invalid_signature` para o `JWT_SECRET` divergente) e `board_session_token accepted`. Então o mesmo `grep` conta o portão antes do corte e a queda depois dele.
- **As duas recusas:** `grep 'disconnecting, board_session_token'` soma as duas e não pega a linha da loja inválida, que diz `disconnecting indoor client`.
- **Sinal de que o release subiu:** `grep 'join anonymous'` vai a zero.
- **Todas as conexões indoor:** o prefixo `Indoor client restaurant_uuid:` continua contando todas.

Os motivos são os do validador da `04`, que não mudou: `malformed`, `invalid_signature`, `invalid_algorithm`, `expired`, `missing_expiration`, `not_yet_valid`, `wrong_subject_type`, `restaurant_mismatch`, `invalid_movement`. Nenhuma linha traz o token, nem claim de token não verificado.

### Arquivos

- `src/nestjs/modules/board/board.gateway.ts`:
  - `isIndoorClient(client)` (novo) é o discriminador único: decide a bifurcação do `handleConnection` e o escopo do `resolveSessionChannel`.
  - No caminho indoor, sem token e com token recusado agora fazem `warn` + `client.disconnect()`. O `client.data.restaurantUuid` passou a ser gravado só para o socket aceito.
  - O escopo do `resolveSessionChannel` passou de `ownSessionId !== undefined && value !== ownSessionId` para `isIndoorClient(client) && value !== ownSessionId`.
  - O fallback do `describeBoardClient` passou de `anonymous` para `unidentified`.
- `src/nestjs/modules/board/board.gateway.spec.ts`:
  - **Base:** os helpers da credencial (`boardSessionToken`, agora sem chaves `undefined`, `connectIndoorWithToken`, `connectIndoorWithoutToken`, `restoreJwtSecret`) e o `JWT_SECRET` de teste subiram para o topo, num `beforeEach`/`afterEach` do arquivo. O `connectIndoor` passou a conectar com a credencial da movimentação dada.
  - **Os testes que afirmavam o anônimo foram invertidos ou trocados, nenhum apagado sem substituto.** O da entrada sem cookie virou dois: sem token desconecta, com token entra. M1, M6 e o do marcador `anonymous` foram reescritos para o socket com credencial. Os "T7: fica anônimo" viraram "RF-02: desconecta", agora com os 12 casos da lista. O "transition" virou dois casos de recusa e um de defesa.
  - **Suítes de emissão:** os indoor de `waiterCalled`, `billRequestedForSession`, attendance receivers, `chargeUpdated` e charge receivers conectam com a credencial da sessão em que se inscrevem.
  - **Casos novos:** `missing_expiration` e `not_yet_valid` em `REJECTED_CREDENTIALS`; `query.app` ausente, array, `'Indoor'` e `client` com token válido seguem pelo cookie; e o indoor com loja e sem movimentação é recusado no `subscribe_channel`.
- `src/nestjs/modules/board/board.controller.spec.ts`: o fixture conecta o indoor com uma credencial da `SESSION`, e o `JWT_SECRET` de teste entra no `beforeAll`/`afterAll` no molde do `API_SECRET`, com um `restoreEnv` para os dois.
- `CLAUDE.md` (do socket):
  - tabela "Namespaces", linha `board`: "cookie; ou credencial de sessão de mesa (`auth.board_session_token`) com `query.app=indoor` + `x-restaurant-uuid`", e a coluna do `subscribe_channel` diz "o indoor, só a da própria credencial"
  - "Autenticação", passo 4: o indoor saiu da lista de caminhos anônimos, e um parágrafo novo diz que o caminho indoor não passa pelos passos 1 a 3
  - "Limites conhecidos": a frase "o id é a única credencial" ficou só para o `invoice`. No `board`, o indoor entra só na sessão da credencial, e o admin na de qualquer movimentação (ver decisões). O item do anônimo foi reescrito sem a frase "até a `06`, o escopo não protege a sala", com link para a feature no `delivery-indoor` (issue #2)
  - linha do `JWT_SECRET`: "divergente, nenhum indoor conecta no `/board`"

### Compatibilidade

- **Eventos e payloads existentes alterados: nenhum.** `events.ts`, `SocketAuthService`, `Gateway` base, o validador da `04`, o `free` e os outros namespaces estão intocados.
- **Quebra pretendida (RN-10):** quem conecta como indoor sem credencial válida passa a cair. Isso inclui a `master` do indoor anterior à `02`, a `feat/indoor-v2` sem a `03`, o link `?session=` compartilhado e a aba sem storage depois de um reload. A conta dessas pessoas segue pelo REST, sem tempo real.
- **O `/client` da mesma página cai por cerca de 0,5 a 1,5 s quando o `/board` é recusado**, e volta sozinho. Esse efeito foi aceito pelo dev e está detalhado em "Contrato entregue". Na prática, quem entra sem credencial perde o tempo real da conta de vez e o da loja ou cozinha só nessa janela.
- **Admin:** sem mudança. Unitário (cookie, sem cookie, inscrição em qualquer movimentação, `board_session_token` ignorado) e servidor reduzido.
- **Log:** `join anonymous` some. A linha "missing" passou de `log` para `warn`. O fallback do `describeBoardClient` agora diz `unidentified`.

### Variáveis de ambiente novas

- **Nenhuma.** Mas o `JWT_SECRET` da VM igual ao da `delivery-api` passou a ser **requisito duro**: divergente ou ausente, todo indoor cai com `rejected: invalid_signature`. É o item 3 do portão que mede isso.

### Decisões que tomei por conta própria

- **Mantive os marcadores de `grep` da `04` e troquei só o `join anonymous` por `disconnecting`.** A task sugeria `Indoor client without board_session_token, disconnecting`. Manter `board_session_token missing`/`rejected: <motivo>` deixa o mesmo `grep` medir o portão antes do corte e a queda depois dele, e a loja na linha permite contar por loja.
- **A linha "missing" virou `warn`** (era `log` na `04`), como a task pede: agora é uma recusa.
- **`client.data.restaurantUuid` só no socket aceito.** Na `04`, ele era gravado antes de olhar a credencial. Assim, o socket recusado sai sem loja, e uma mensagem que chegasse depois do `disconnect` cairia no "has no restaurant room" do `resolveSessionChannel`.
- **O escopo do `subscribe_channel` usa `app === 'indoor'`, e não "tem `boardMovementId`".** É o mesmo discriminador da bifurcação do `handleConnection`. Com ele, "nenhum caminho aceita indoor sem `data.boardMovementId`" vale mesmo se o handshake regredir: um indoor sem movimentação é recusado em toda inscrição (há teste, e a mutação de volta para o `!== undefined` da `04` o derruba). Os valores de `query.app` que vão para o caminho herdado (ausente, array, `'Indoor'`, `client`) e o admin continuam sem escopo.
- **`anonymous` virou `unidentified` no `describeBoardClient`, mantido como defesa.** Um cookie cujo `public_id` não seja string chegaria lá. Nenhum teste depende do marcador, e `grep anonymous` no gateway fica vazio.
- **As suítes de emissão e o fixture do `board.controller.spec.ts` passaram a conectar o indoor com credencial**, em vez de continuar com o socket anônimo que não existe mais. Sem isso, 102 testes do board caíam.
- **M1 trocou de sujeito.** Quem se inscreve no UUID cru de outra loja agora é o PDV (`adminB`), e a tentativa do indoor fica `IGNORED`. A invariante da feature 28 (sala de UUID cru não é sala de loja) precisa de alguém que ainda consiga se inscrever nele.
- **Acrescentei `missing_expiration` e `not_yet_valid` à lista de recusas do gateway.** A lista da `04` não os tinha, e a task pede "cada motivo da `04`".
- **Acrescentei o caso "`query.app` não-indoor com token válido segue pelo cookie"**, para provar que a credencial sozinha não abre o caminho indoor.
- **`CLAUDE.md`: diverge do texto da task sobre o admin.** A task pedia que o `CLAUDE.md` dissesse que o admin entra "na [sessão] da loja que declara". O código não confere isso: o `resolveSessionChannel` só exige que o admin tenha declarado *alguma* loja e aceita qualquer UUID de movimentação. Escrevi o que o código faz: o admin entra na sessão de qualquer movimentação cujo UUID souber, inclusive de outra loja. Escopar por loja pede mudança na `delivery-api` (RN-05 da feature 28).
- **`CLAUDE.md`: não mexi nas duas menções a `delivery-board`.** São as linhas "`delivery-indoor` (repo `delivery-board`)" na visão geral e "o `delivery-board`, por exemplo" no fluxo SDD, e ficam fora do escopo da task. O link da feature agora aponta para `sgrande-delivery/delivery-indoor#2`.
- **`board.controller.spec.ts`: extraí `restoreEnv`** para restaurar o `API_SECRET` e o `JWT_SECRET` sem repetir o `if/else`.
- **Teste manual num servidor reduzido** (`SharedModule` + `BoardModule`, porta 3098, segredos de teste), como na `04`: a worktree não tem `.env` nem a conta do Firebase que o app completo exige no boot. O `socket.io-client` foi instalado num diretório temporário e removido depois.

### Verificação

- `npm run lint`: 0 erros, 1 warning que já existia (`src/main.ts:29`, `no-floating-promises`)
- `npx tsc -p tsconfig.build.json --noEmit --incremental false`: sem erros
- `npm run test`: 21 suítes, 569 testes passando (eram 558), com o `room-targets.spec.ts` verde

**Mutações**, aplicadas uma de cada vez sobre uma cópia e restauradas com o sha256 conferido:

| Mutação | Testes que caem |
|---|---|
| indoor sem token passa (volta ao anônimo da `04`: grava a loja e retorna, sem `disconnect`) | 3: o da entrada sem token, o do `grep` das três linhas e o estado inicial da suíte de escopo |
| credencial recusada passa | 14: as 12 recusas, o `grep` e o estado inicial |
| escopo de volta ao `ownSessionId !== undefined` da `04` | 1: o indoor com loja e sem movimentação |
| loja gravada antes de olhar a credencial | 14 |
| as três primeiras juntas | 18, inclusive os dois "o indoor recusado nunca chega a uma sala de sessão" |

Com só a primeira ou só a segunda mutação, esses dois testes de sala continuam verdes, porque o escopo novo segura sozinho. Cada camada tem teste próprio.

**Teste manual** (`socket.io-client` 4.8.4 contra o servidor 4.8.3):

- indoor sem token e indoor com token de outro segredo: `connect` e depois `disconnect` com `io server disconnect`, nenhum evento recebido
- indoor com credencial de M1: ficou conectado; `subscribe_channel(M2)` gerou o `warn` de "not its board session"; dos dois `POST /board-sessions/<M>/products` (201 `OK`), só o de M1 chegou
- admin sem cookie: `io server disconnect`
- admin com cookie: inscrito em M2, recebeu o evento de M2
- log do servidor: as três linhas acima e nenhum `eyJ` (início de JWT)

### Como testar

1. `npm run start:dev`, ou um servidor com o `BoardModule`, com `JWT_SECRET` e `API_SECRET` no ambiente.
2. Assinar um token à mão (`jwt.sign({ iat, exp, sub_type: 'board_session', board_movement_id: '<M1>', restaurant_uuid: '<loja>' }, JWT_SECRET, { algorithm: 'HS256' })`), ou pegar do `Location` do redirect do QR da API de dev.
3. Conectar um `socket.io-client` em `/board` com `query: { app: 'indoor' }` e `auth: { 'x-restaurant-uuid': '<loja>' }`, sem token: o cliente recebe `disconnect` com `io server disconnect`, e o log diz `disconnecting, board_session_token missing`.
4. Repetir com `board_session_token: '<jwt>'`: o log diz `board_session_token accepted`.
5. `emit('subscribe_channel', '<M1>')` e `curl -X POST http://localhost:3002/board-sessions/<M1>/products -H "Authorization: Bearer $API_SECRET" -H "Content-Type: application/json" -d '{}'`: o evento chega. Inscrever em `<M2>` loga `which is not its board session`, e o evento de M2 não chega.
6. O painel de dev (`admin-dev.sgrande.delivery`) abre a gestão de mesas e acompanha uma mesa: **não feito aqui**.

### Ordem de deploy

Último passo da feature, depois da `04` e da `05` em produção e **só com o portão cumprido**. O PR vai como rascunho, e o pré-release não deve ser promovido antes dos cinco itens acima. Se a contagem enganar, o `rollback.yml` para a tag anterior devolve o caminho anônimo.

### Rodada 2: rebase sobre a `05` (2026-12-04)

O review liberou o PR como rascunho. O coordenador rebaseou a 06 sobre `origin/task/05-board-session-disconnect-on-free` (`076d288`, PR socket-api#98), e eu resolvi o primeiro commit.

**Commit `6cacc1b`, reaplicado como `6f4c37e`.** Os dois comportamentos foram mantidos:

- **`board.gateway.spec.ts`, M1:** fica o lado da 06 (o PDV `OK` no UUID cru e o indoor `IGNORED`) com o `await emitAllStoreEvents()` da `05`.
- **`board.gateway.spec.ts`, `describe` do `free` da `05`:**
  - O `indoorAnonymousAtFreed`, que na 06 não existe mais, virou `indoorRefusedAtFreed`. Ele conecta sem token, é recusado no handshake e tenta se inscrever na movimentação liberada.
  - O `disconnect` do handshake fica registrado em `disconnectedAtHandshake`, e os mocks de `disconnect` são limpos antes dos testes, que assim medem só o que o `free` faz.
  - O teste do estado inicial afirma que o recusado caiu no handshake, sem `client.data` e fora da sala da sessão.
  - O RN-07 da `05` continua provando o que dá para provar na 06: o admin inscrito na movimentação liberada e o indoor de outra mesa ficam, e o recusado no handshake não é derrubado de novo pelo `free` nem contado na linha `disconnected 2 indoor socket(s)`.
  - O save/restore do `JWT_SECRET` por suíte saiu, porque o hook do arquivo, da 06, já cobre.
  - O filtro em linha do teste de estado inicial da suíte de escopo da 06 passou a usar o helper `disconnectedSockets`, que veio com a `05`.
- **`board.controller.spec.ts`:**
  - Ficou um helper de cada, os da 06: o `boardSessionToken` do topo, assinado com o `JWT_SECRET` do arquivo, e o `restoreEnv` no `beforeAll`/`afterAll`.
  - Saíram da `05` o segundo `boardSessionToken`, o `BOARD_SESSION_SECRET`, o `previousJwtSecret` do `describe` e o `afterEach`.
  - O `indoorAtSession` do fixture base, que na `05` era anônimo e agora tem credencial de `SESSION` e está inscrito, passa a cair no `free` de `SESSION` junto com o `indoorOfSession`, os dois com `disconnect(false)`. No `free` de outra movimentação, ele fica.

Saídas depois do primeiro commit resolvido:

- `npx tsc -p tsconfig.build.json --noEmit --incremental false`: sem erros, exit 0
- `npx tsc -p tsconfig.json --noEmit --incremental false`, que inclui os specs (onde o TS2393 aparecia): sem erros, exit 0
- `npm run lint`: 0 erros, 1 warning que já existia (`src/main.ts:29`)
- `npm run test`: 21 suítes, 588 testes passando, com o `room-targets.spec.ts` verde

**Commit `cc269ba` (docs): parado com conflito no `CLAUDE.md`, linhas 120 a 126.** São os dois itens de "Limites conhecidos": o do `subscribe_channel` e o do caminho indoor, que a `05` também editou. Não resolvi, por instrução: essa parte é do coordenador. O rebase está em andamento, com `CLAUDE.md` em "Unmerged paths" e nenhum comando restante depois dele.

# 03 — Pix: cobrança, copia e cola no celular, QR no tablet, espera, troca de forma e confirmação

**Issue:** [#63](https://github.com/sgrande-delivery/delivery-indoor/issues/63)
**Feature:** [Pagamento da conta da mesa pelo app](../spec.md) — issue #24
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 01 ([#61](https://github.com/sgrande-delivery/delivery-indoor/issues/61)), 02 ([#62](https://github.com/sgrande-delivery/delivery-indoor/issues/62)); #22 — linha 02 ([#47](https://github.com/sgrande-delivery/delivery-indoor/issues/47), nome de quem pede); #23 — linhas 01 ([#53](https://github.com/sgrande-delivery/delivery-indoor/issues/53)), 06 ([#58](https://github.com/sgrande-delivery/delivery-indoor/issues/58)) e 07 ([#59](https://github.com/sgrande-delivery/delivery-indoor/issues/59))
**Status:** executada
**Alinhado a #23 (#58, #59, #60) (2026-11-23):** a rota é `/board/payment` (#59); o listener segue o contrato de consumidor do `useBoardSocket()` e relê a conta pela lista única da #58 (decisão 9); o "Chamar garçom" da confirmação é o `ConnectedWaiterCallButton` da #59 com `variant="ghost"`; e a premissa da decisão 10 ("e o garçom foi avisado") foi medida no `delivery-admin`, com o mesmo default do encerramento da #60.

## Objetivo

O caminho de ponta a ponta. O cliente gera o Pix, a tela espera o pagamento e sai da espera sozinha quando a cobrança é aprovada. No celular o copia e cola vem primeiro, e no tablet, o QR. A task cria a máquina da cobrança que o cartão (04) e as carteiras (05) reaproveitam:

- a criação idempotente;
- a tentativa guardada no aparelho, em memória;
- o `board.charge_updated` e o `GET` como rede de segurança.

Ela entrega também os desfechos: confirmação, expiração, recusa e "trocar forma de pagamento", que pede o cancelamento. O que atravessa o reload e as recusas da criação por status são da 06.

## Contexto

### Estado atual (depois da 01 e da 02)

- A tela de pagamento existe em `/board/payment`, com o formulário em três lugares (01, mudanças 6 e 7). O rodapé tem o lugar do CTA (01, mudança 6; 02, mudança 5).
- `useResolvedAmount(options)` entrega `{ amount, split_mode }` ou o erro (02, mudança 2). `resetAmount()` volta a escolha ao inicial.
- `BoardPaymentProvider` guarda a forma e o valor escolhidos (01 e 02). `boardPaymentOptionsQueryKey` e `remainingCents` vêm da 01.
- **O nome de quem pede** é da #47: `usePerson()` (`{ person, needsPerson, setPerson }`) e o `PersonNameDialog` com os modos `first-send` e `change` (#47, mudanças 2 e 3).
- **O socket do `/board`** é da #58. O `SocketStore` fica em module scope, o `BoardRealtime` (montado em `src/App.tsx`) mantém a sala da movimentação em toda rota enquanto a sessão está `ready` e reemite `subscribe_channel` no `connect`, e `useBoardSocket()` (`src/hooks/use-board-socket.ts`) expõe o snapshot `{ socket, isConnected }`. O contrato de consumidor está na decisão 6 da #58. Esta task **não** cria `SocketStore`, não emite `subscribe_channel` e não chama `connect`/`disconnect`.
- **As chaves da conta** são da #53 (`boardMovementQueryKey`, `boardProductsQueryKey`, `boardPaymentsQueryKey`), e a lista delas é a `BOARD_BILL_QUERY_KEYS` da #58 (`src/components/board/realtime/board-bill-keys.ts`), em que a 01 pôs `boardPaymentOptionsQueryKey` no grupo `movement`. `resolveBoardBillQueryKeys(id, ALL_BOARD_BILL_KEYS)` relê a conta inteira com `payment-options` junto.
- **"Chamar garçom"** é da #59: o `ConnectedWaiterCallButton`, pela tabela "Consumidores fora da conta" de lá. Ele não tem a variante `ghost` que a confirmação desenha, e esta task a acrescenta (mudança 7).
- **Primitivos:** `Overlay` (painel sem mídia de 540, `dialogMetrics.plainInlineSize`, `src/components/ui/Overlay.tsx:60`), `Button` com `loading` (`Button.tsx:192`), `Toast` (`show({ message, variant, action })`, `Toast.tsx:28-35`), `PanelTransition` e `SheetBackdrop`.
- **Já vendorado:** `pixPaymentMetrics` (`src/theme/component-tokens.ts:4364`), `staticSurfaces` e `formatClockTime` (`src/helpers/clock-time.ts`, da #38).
- **Ícones** já na união: `qr_code_2`, `content_copy`, `timer`, `progress_activity`, `check_circle`, `close`, `receipt_long`, `room_service`, `error` e `refresh`.

### Contrato da cobrança

Da [delivery-api#1609](https://github.com/sgrande-delivery/delivery-api/issues/1609), emendada em 2026-11-23 (tasks [#1636](https://github.com/sgrande-delivery/delivery-api/issues/1636), [#1762](https://github.com/sgrande-delivery/delivery-api/issues/1762) e [#1763](https://github.com/sgrande-delivery/delivery-api/issues/1763)). **Nada disso existe ainda**: a tela é construída contra o contrato.

```
POST /api/client/boardMovements/{id}/charges
  headers: x-restaurant-id, Idempotency-Key
  body: {
    amount: int,                                   // centavos, > 0 (02)
    split_mode: 'full' | 'equal' | 'custom',       // (02)
    person: string,                                // o nome de quem paga (decisão 4)
    instrument: { kind: 'pix', channel: 'pix' }    // a 04 e a 05 mandam os outros
  }
  → 201 { id, status, amount, expires_at, refusal_reason, amount_pending,
          pix?: { copy_paste, qr_code_base64 }, redirect_url?, cancel_token }
        cancel_token: 64 hex, SÓ nesta resposta
        pix e redirect_url podem não ter vindo: chegam com o payment.charge_created
  valor ≤ 0, acima do saldo, loja sem canal → 422 · inexistente/outra loja → 404
  liberada ou paga → 409 · acima do throttle → 429          (por status: 06)

GET /api/client/boardMovements/{id}/charges/{chargeId}
  → 200 { id, status, amount, expires_at, refusal_reason, pix?, redirect_url? }
  cobrança de outra movimentação ou loja → 404

POST /api/client/boardMovements/{id}/charges/{chargeId}/cancel
  body: { cancel_token }
  → 202 <objeto>, status "pending"           pedido aceito; o estado final vem do conector
  → 200 <objeto>, status refused|expired|canceled   já encerrada sem pagamento
  paga → 409 board_charge_already_paid · token que não confere → 403 board_charge_cancel_forbidden
  inexistente/alheia → 404 board_charge_not_found · token ausente → 422 · throttle → 429
```

- `status` ∈ `pending | paid | refused | expired | canceled`, a projeção do vocabulário do conector.
- `amount` é inteiro em centavos.
- `expires_at` é ISO 8601 com fuso, ou `null`.
- `refusal_reason` é `null` fora de `refused`. Em `refused`, é um de `declined | invalid_card_data | card_not_accepted | not_authorized | unavailable | temporarily_unavailable | unknown`. Hoje nenhum conector manda o motivo, e toda recusa sai `unknown`.
- **Idempotência** (`IdempotencyKeyMiddleware` da api, medido pela [#48](../../22-indoor-cart-order-v2/tasks/48-send-order-confirmation.md)):
  - a resposta 2xx ou 4xx fica registrada e é repetida para a mesma chave, e a 5xx não;
  - chave em voo responde 409 `idempotency_key_in_flight`, com `Retry-After: 1`;
  - a mesma chave com outro corpo responde 422 `idempotency_key_payload_mismatch`;
  - repetir a criação com a mesma chave devolve o mesmo `cancel_token` (#1762, mudança 3).

### Contrato do socket

Da [delivery-socket-api#66](https://github.com/sgrande-delivery/delivery-socket-api/issues/66), na versão revisada em 2026-11-23 que o dev escolheu. Namespace `/board`, sala `board_session:<movimentação>`, a mesma que a conta assina pela #58.

```ts
type BoardChargeUpdatedPayload = {
  charge_id: string;           // o id do POST /charges
  status: 'pending' | 'paid' | 'refused' | 'expired' | 'canceled'; // valor desconhecido passa intacto
  amount: number;              // centavos
  expires_at: string | null;
};
```

- **Sem replay.** O primeiro evento de uma cobrança é o `pending` que segue o `payment.charge_created`, e é a deixa para ler o `GET`, que então já traz o `pix`.
- **O mesmo estado pode chegar mais de uma vez, e fora de ordem.** Estado terminal é final para aquele `charge_id`.
- **O que cada aparelho faz** (tabela da #66, inline):

| Quem | `status` | Reação |
|---|---|---|
| quem criou a cobrança | `pending` | sem `pix` ainda, lê o `GET`; com `pix`, nada |
| | `paid` | sai da espera para a confirmação e invalida a conta; **não** promete conta fechada (RN-02) |
| | `refused` | lê o `GET` para o motivo e oferece outra forma |
| | `expired` | oferece gerar outro Pix |
| | `canceled` | volta à escolha da forma |
| | desconhecido | lê o `GET` |
| outro aparelho | `pending` | invalida `payment-options` (o aviso de andamento é a 01, pelo `amount_pending`) |
| | terminal | invalida `payment-options` e a conta |
| todos | `board_payment_added` | segue invalidando a conta pela #58. **Não tira ninguém da espera** (RN-08) |

### Requisitos cobertos

- **RF-08:** o Pix é criado, e a tela mostra o valor, a expiração em contagem e "aguardando pagamento", com a promessa de que a conta atualiza sozinha.
- **RF-09:** no celular o copia e cola vem primeiro.
- **RF-10:** no tablet o QR vem em destaque.
- **RF-10a:** a tela cheia do Pix e da confirmação no tablet em pé, e o painel no deitado.
- **RF-13:** "trocar forma" pede o cancelamento e volta à escolha sem perder o valor.
- **RF-14:** a confirmação, com a conta atualizada sem recarregar.
- **RF-15:** recusa com o motivo, e expiração com "gerar outro".
- **RF-16:** o tempo real, com a leitura de estado como rede.
- **RF-17**, o texto: "conta quitada" só com o saldo zerado.
- **RF-18**, dentro da vida da página: navegar e voltar retoma a cobrança. O reload é da 06.
- **RN-01:** o saldo é relido antes de criar.
- **RN-02:** a confirmação diz o que ainda falta.
- **RN-05:** nada persiste, e o nome no tablet é por pagamento.
- **RN-06:** a contagem é cosmética.
- **RN-07:** a chave é por tentativa.
- **RN-08:** só a própria cobrança tira da espera.
- **RN-09:** releitura no `connect` e ao voltar o foco.
- **RN-10:** o nome é o da sacola, no celular.
- **Decisão pendente 3 da spec.**

### Referência de design

Canvas Brasa Punch Indoor. Layout, hierarquia, copy e estados; token pelo tema.

- **Celular — `Conta · celular · Pix gerado`:**
  - cabeçalho com `close`, "Pagar com Pix" e "{loja} · Mesa {n}";
  - cartão com "Valor do Pix" (11 `muted`), o valor (display 34), a pílula "Expira em 09:42" (`timer`, tinta de `warn`), o QR de 150 e "Mostre o QR para pagar de outro celular";
  - cartão com `progress_activity` girando, "Aguardando pagamento…" e "A conta da mesa atualiza sozinha quando o Pix cair.";
  - os três passos: "Copie o código Pix abaixo", "No app do seu banco, escolha Pix › Copia e cola" e "Confira o valor e confirme";
  - rodapé fixo com o CTA "Copiar código Pix" (`content_copy`) e a ação de texto "Trocar forma de pagamento".
- **Tablet em pé — `Pagamento · tablet em pé · Pix gerado`** (tela cheia, sem a barra superior):
  - `close` de 44 ("Fechar e voltar para a conta"), "Mesa {n} · Pix", "Cobrança gerada às 20:32" e a pílula do `timer` com "09:42";
  - "Aponte a câmera do seu celular" (display 32) e o valor (40);
  - o QR de 420 num cartão de raio 26;
  - os três passos: "Abra o app do seu banco", "Escolha **Pix › Ler QR code**" e "Confira o valor e confirme";
  - a pílula "Aguardando pagamento…" e a nota "A conta da mesa atualiza sozinha quando o pagamento cair — ninguém precisa avisar o garçom.";
  - no pé, o `ghost` "Copiar código em vez do QR" e o texto "Trocar forma de pagamento".
- **Tablet deitado — `Conta · tablet deitado · Pix gerado`:** diálogo centrado sobre a conta, com o QR à esquerda e "Aponte a câmera do seu celular", "Abra o app do banco › Pix › Ler QR code. A conta da mesa atualiza sozinha quando o pagamento cair.", o valor (36) com a pílula, "Aguardando pagamento…" e as ações "Copiar código" e "Trocar forma".
- **Confirmação — `Pagamento · tablet em pé · confirmado`** (tela cheia):
  - `check_circle` de 62 num círculo de 120 em `success` tingido, "Pagamento confirmado" (display 34) e "Recebemos o seu Pix. A conta da mesa já foi atualizada e o garçom foi avisado.";
  - o cartão com "Valor pago", "Forma", "No nome de", "Confirmado às" e "Falta pagar na mesa", com "R$ 0,00 · conta quitada" em `success`;
  - o CTA "Ver a conta da mesa" (`receipt_long`) e o `ghost` "Chamar garçom";
  - a nota "Este tablet é da mesa: nada do seu pagamento fica salvo aqui. Precisa de nota fiscal? Peça no caixa."
- **Design system:** `design-system/components/PixPanel/README.md`: valor display 28/800, expiração com `timer` em `warn`, QR, "Aguardando pagamento…" com `progress_activity` em `info`, os passos, o CTA de copiar e "Trocar forma de pagamento"; copiar confirma com toast; expirado oferece gerar outro, e recusado, trocar de forma.

  **O README diverge da RN-08 corrigida:** diz que a tela espera "`status: paid` ou o evento de pagamento da conta". Vale a spec: só a própria cobrança. A correção do README fica fora desta pasta (follow-up).

**Onde o canvas e o primitivo divergem, vale o primitivo** (precedente da #38 e da #43). O diálogo do tablet deitado tem 720 em duas colunas no canvas, e aqui é o `Overlay` de 540 numa coluna, com o QR em cima. O Pix em pé tem 820 no canvas, e a tela cheia ocupa a viewport, que é o que a RF-10a pede.

### Inventário do `delivery-client` @ `ceed49a9` (`src/components/checkout/pix/`)

| Caminho | Decisão | Motivo |
|---|---|---|
| `use-countdown.ts` | porta | Tique de 1 s, `Math.max(0, …)` e `isExpired` em zero (`:19`, `:53-61`). Data passada ou ilegível dá `remainingMs: null` |
| `format-date-time.ts` | porta só `formatCountdown` | `mm:ss` ou `h:mm:ss`. A hora da cobrança usa o `formatClockTime` da #38 |
| `PixExpiryPill.tsx` | porta | `role="timer"`, some com `remainingMs` nulo. A copy de zero muda: aqui a contagem não declara expirado (RN-06) |
| `PixQrCard.tsx` | adapta | O `<img>` do `qr_code_base64`, com prefixo PNG para base64 nu (`:76-86`) e moldura branca fixa (`:33-47`). O rótulo "Valor do pedido" vira "Valor do Pix", e o tamanho passa a ser prop (150, 280 e 420) |
| `PixCopyCode.tsx`, `src/hooks/use-copy-to-clipboard.ts` | portam | `navigator.clipboard` com o `textarea` de reserva (`:8-41`), toast de sucesso e de erro. Copia `pix.copy_paste` |
| `PixHowToPay.tsx`, `PixHowToPayStep.tsx`, `PixSpinner.tsx`, `PixScreenBody.tsx` | portam | Os passos ganham as duas variantes de copy (copia e cola e QR) |
| `PixWaitingFooter.tsx`, `PixChargePendingScreen.tsx` | adaptam | Sai o link do pedido (`orderDetailAction`). O "Estamos gerando seu pagamento" vira o estado "sem código ainda" (decisão 7) |
| `PixPaidScreen.tsx`, `PixReceiptCard.tsx`, `PixReceiptRow.tsx` | adaptam | Ficam o selo, o título e as linhas. Sai o ETA e o `OrderSuccessActions`. O objeto da cobrança não tem `paid_at` nem nome da forma (decisão 10) |
| `use-pix-status.ts` | adapta a ideia | Lá: query do pedido, refetch em foco e reconexão, polling de 15 s só com socket caído, e `/client` + `user`. Aqui: query da cobrança, foco, `connect` do `/board` e o `board.charge_updated` (decisões 6 a 8) |
| `OrderPaymentScreen.tsx`, `OrderPaymentHeader.tsx` | adaptam a ideia | O roteamento por estado vira o `PaymentStepHost`. Sai o `useWhoami` (`:6`, `:74`) |
| `PixPaidArrivalCard.tsx`, `PixOffline*`, `PixKeyCard.tsx`, `offline-pix-status.ts`, `order-detail-action.ts`, `order-payment.ts` | descartam | Entrega, Pix offline da loja e o pedido |

### Decisões

1. **Uma máquina para toda cobrança.** `BoardChargeProvider` (`src/providers/board-charge/`) fica na raiz, dentro do `BoardPaymentProvider` da 01, e guarda **uma tentativa por vez**, em memória:

   ```ts
   interface ChargeAttempt {
     movementId: string;
     chargeId: string;
     channel: PaymentChannel;      // pix aqui; card e wallet_* na 04 e na 05
     cancelToken: string | null;   // do 201; só em memória nesta task (a 06 decide o storage)
     person: string;               // o nome mandado; só em memória
     createdAt: number;            // relógio local, para "Cobrança gerada às"
     status: BoardChargeStatus;    // o último visto; terminal é final
     observedPaidAt: number | null; // quando ESTE aparelho viu o `paid` enquanto esperava
     isViewOpen: boolean;          // a espera pode ser fechada sem perder a cobrança
   }
   ```

   O objeto da cobrança (valor, `pix`, `expires_at`, motivo) mora no React Query, em `['board-charge', movementId, chargeId]`, semeado com o 201. A transição de estado é pura (`charge-attempt.ts`): `applyChargeStatus(attempt, status, source)` aplica a regra de terminal final e de repetição.

   Navegar para o cardápio e voltar não perde a tentativa (RF-18 dentro da página), e girar o tablet troca o lugar da espera sem trocá-la.
2. **A chave de idempotência é por tentativa de conteúdo** (RN-07), no molde da decisão 1 da #48.
   - O conteúdo é `{ amount, split_mode, person, channel }`.
   - **A chave é reaproveitada** quando a tentativa anterior com o mesmo conteúdo terminou sem resposta, com 5xx ou com 409 `idempotency_key_in_flight`. É o caso em que a cobrança pode ter nascido, e a repetição devolve o mesmo 201, com o mesmo `cancel_token`.
   - **Uma chave nova** sai depois de qualquer 2xx ou 4xx, ou quando o conteúdo muda.
   - O 409 `idempotency_key_in_flight` repete sozinho **uma** vez, depois do `Retry-After`.
   - O gerador é o `createSessionToken` da #46 (`src/services/cart.ts`), com o v4 por `crypto.getRandomValues` fora de contexto seguro. `crypto.randomUUID` não existe em `http://` de rede local, que é onde o tablet de teste abre o dev server.
   - O pagamento não depende do carrinho: a 03 **importa** `randomUuid()` de `src/helpers/random-uuid.ts`, que a #46 cria (alinhado com a #22 em 2026-11-23). Não extrai nem recria o gerador.
3. **O toque em "Gerar Pix" faz, nesta ordem:**
   1. a validação do valor (02): `ok: false` marca o erro do campo, e para;
   2. o nome (decisão 4);
   3. a releitura do saldo, `queryClient.fetchQuery` de `payment-options` com `staleTime: 0` (RN-01). Se o valor resolvido mudou em relação ao que o CTA mostrava, a tela **não** cria a cobrança: atualiza o CTA e avisa "A conta mudou: agora falta {R$}. Confira o valor e toque de novo." (**derivada**). Com o valor livre acima do saldo novo, vale o erro do campo;
   4. o `POST`, com o CTA em `loading` do toque até a resposta. O segundo toque não faz nada (`disabled` enquanto a mutação está pendente), e a chave cobre o resto.

   Offline, o CTA nem habilita (01, decisão 12).
4. **O nome de quem paga.** A API pede `person`, e é ele que aparece em "Pix · Rafael" na conta (RN-10).
   - **No celular** (fora do `tabletShellMediaQuery`), vale o nome da sacola, de `usePerson()`. Sem nome salvo, abre o `PersonNameDialog` no modo novo `pay`, e confirmar grava pelo `setPerson` da #47, porque o aparelho é da pessoa.
   - **No tablet** o nome é pedido **a cada pagamento**, com o campo vazio, e não é gravado. O nome salvo da #47 é de quem pediu por último naquele aparelho, e usá-lo poria o pagamento no nome de outra pessoa (RN-05).
   - O nome passa pela normalização da #47 (`normalizePersonName`, 60 caracteres no máximo). A 1636 diz só "string curta" para o `person`; os 60 são o menor limite medido no caminho do nome.
5. **O lugar da espera** (`PaymentStepHost`), com a tentativa aberta:

   | Formato | Lugar |
   |---|---|
   | Celular | a página `/board/payment` troca o formulário pelo passo (cabeçalho com `close`) |
   | Tablet em pé | o `Sheet` da 01 fecha, e abre a `PaymentFullScreen` |
   | Tablet deitado | o `Overlay` sobre a conta |

   - A `PaymentFullScreen` é componente da mesa sobre o `Modal`, com `PanelTransition`, `role="dialog"`, `aria-modal` e `aria-labelledby`. É o molde do `PersonNamePanel` da #47.
   - **Fechar a espera não cancela** (decisão pendente 2 da spec): `isViewOpen` vira `false` e a tela volta para `/board`. A cobrança continua sendo acompanhada.
   - Abrir o pagamento de novo, com a tentativa pendente, mostra a espera, e não o formulário.
   - No tablet deitado, a coluna da 01 troca o formulário por um aviso "Seu Pix de {R$} está aguardando pagamento." com "Ver o Pix" (**derivada**), para não abrir uma segunda cobrança por baixo.
6. **Sair da espera: só a própria cobrança** (RN-08). Mudam o estado só:
   - um `board.charge_updated` com `charge_id === attempt.chargeId`;
   - ou o `GET` dessa cobrança.

   O `board_payment_added` não está em nenhum caminho desta task.
7. **Pix sem código ainda.** O 201 pode chegar sem `pix`, porque o código vem com o `payment.charge_created` (#1636).
   - A tela mostra "Gerando o seu Pix…" (**derivada** do `PixChargePendingScreen` do client) e lê o `GET` quando chega o `pending` da própria cobrança.
   - Como o `pending` pode ter chegado **antes** do 201 (e aí o aparelho ainda não sabia que a cobrança era sua), há também uma leitura com intervalo crescente, só enquanto falta o código: 2, 4, 8 e 16 s, e para.
   - Sem código depois disso, a tela diz "Não conseguimos gerar o código do Pix." com "Tentar de novo" (um `GET`) e "Trocar forma de pagamento".

   É espera por dado, e não polling de estado (decisão pendente 3 da spec).
8. **Rede de segurança do estado** (RN-09, decisão pendente 3):
   - a query da cobrança tem `refetchOnWindowFocus: true` e `staleTime: 0`. Voltar do app do banco relê;
   - no `connect` do socket (`socket.on('connect', handler)`, com o `off` pela referência), com a tentativa pendente, relê. A reinscrição na sala é da #58;
   - a contagem chegando a zero relê. Ainda pendente, relê de novo em 5, 15 e 30 s, e para. A tela **não** declara expirado (RN-06): mostra "00:00" e continua aguardando, com "Trocar forma de pagamento" como saída.
9. **O listener.** `useBoardChargeEvents` (`src/providers/board-charge/`) lê o `socket` de `useBoardSocket()` e registra `board.charge_updated` e `connect` nele, com um `off` pela referência para cada `on` (rule `socket-da-mesa`), pelo contrato de consumidor da #58 (decisão 6 de lá): retorna cedo com `socket` nulo, tem o `socket` nas dependências do efeito (a instância muda com a sessão), e o handler de `connect` só relê REST, sem contar com a sala já reinscrita. O handler do evento:
   - descarta payload que não é objeto com `charge_id` e `status` em texto;
   - **própria cobrança:** aplica `applyChargeStatus`. Releitura no `pending` sem código, no `refused` e no desconhecido. No `paid`, grava `observedPaidAt` (se a espera estava aberta), invalida `resolveBoardBillQueryKeys(id, ALL_BOARD_BILL_KEYS)` (a conta e `payment-options`), e chama `resetAmount()`;
   - **outra cobrança:** no `pending`, invalida só `boardPaymentOptionsQueryKey(id)`; no terminal, `resolveBoardBillQueryKeys(id, ALL_BOARD_BILL_KEYS)`. Nenhuma chave é montada à mão;
   - repetição `(charge_id, status)` não reage duas vezes, e `pending` depois de terminal é ignorado (RN-12 da #66).
10. **A confirmação** (`PaymentConfirmed`), com o `paid`. O objeto da cobrança **não traz** hora de confirmação, nome da forma nem pessoa:
    - **"Valor pago":** `charge.amount`;
    - **"Forma":** o canal da tentativa, com o nome e o ícone da 01;
    - **"No nome de":** `attempt.person`;
    - **"Confirmado às":** `observedPaidAt`, a hora em que **este aparelho** viu o `paid` enquanto esperava. Sem ela, a linha não aparece. Inventar a hora da leitura atrasada seria mentir;
    - **"Falta pagar na mesa":** `remainingCents` da releitura de `payment-options` depois do `paid`, com skeleton enquanto ela chega. A linha de pagamento é criada na mesma transação da confirmação (RN-09 da 1609), então a releitura já a enxerga. Com zero, "R$ 0,00 · conta quitada" com `check_circle` em `success`; senão, o valor, sem promessa de conta fechada (RN-02).

    A frase do canvas diz "e o garçom foi avisado". **O default aqui é tirar essa parte:** nenhum caminho da plataforma avisa o garçom de um pagamento pelo app. O `board_payment_added` vai para a sala da mesa, e o painel do PDV está nela, mas a tela de gestão de mesas não o escuta: ela ouve só `board_session_created`/`completed`, `board_bill_requested` e `board_totals_changed`, que não sai em pagamento (medido no `delivery-admin` `origin/master` em 2026-11-23, `src/pages/board-management/hooks/useBoardManagementSocketEvents.ts:47-63`). Só a tela de controle de uma mesa, se aberta, ouve o pagamento (`registration/board/hooks/useBoardControlSocketEvents.ts:121`). A chamada de garçom é outra frente (delivery-api#1610). É o mesmo default do bloco de encerramento da #60 (decisão 9 de lá), que tira "O garçom já foi avisado". Confirmar com o dev. "Ver a conta da mesa" encerra a tentativa e vai para `/board`. O "Chamar garçom" é o `ConnectedWaiterCallButton` da #59 com `variant="ghost"`.
11. **"Trocar forma de pagamento"** (RF-13), com spinner no próprio botão:

    | Resposta do cancelamento | O que a tela faz |
    |---|---|
    | 202 (`pending`) ou 200 (`refused`, `expired`, `canceled`) | encerra a tentativa e volta ao formulário, com o valor e a forma mantidos |
    | 409 `board_charge_already_paid` | a cobrança foi paga: aplica `paid` e mostra a confirmação |
    | 403, 422, ou tentativa sem `cancel_token` | encerra e volta, com o toast "Não conseguimos cancelar o Pix anterior. Ele vale até {HH:mm}; se for pago, a conta mostra." (**derivada**) |
    | 404 `board_charge_not_found` | encerra e volta |
    | 429, 5xx ou rede | fica na espera, com o toast de erro e "Tentar de novo" |

    Encerrada a tentativa, um `paid` que chegue depois para aquele `charge_id` é pagamento de verdade: cai no ramo "outra cobrança", e a conta mostra. Offline o botão fica desabilitado, porque a mutação nasceria pausada.
12. **Recusa e expiração.**
    - **Recusa:** `ChargeRefused` com a frase do `refusal_reason` (Copy), "Escolher outra forma" (volta ao formulário) e "Tentar de novo" (nova tentativa com a mesma escolha e chave nova). Motivo fora do conjunto, ou `null` em `refused`, usa a frase de `unknown`.
    - **Expirado:** o Pix mostra "Este Pix expirou", com "Gerar outro Pix · {R$}" e "Trocar forma de pagamento". Gerar outro refaz a decisão 3 com o nome da tentativa, sem perguntar de novo.
    - **`canceled` vindo do servidor** (estorno, ou cancelamento confirmado por outro caminho): volta ao formulário, com o toast "A cobrança foi cancelada." (**derivada**).
13. **Nada é persistido nesta task.** Tentativa, `cancel_token`, nome e código Pix ficam em memória. O registro em `sessionStorage` e a retomada depois do reload são da 06. No tablet, ao fim da tentativa, nada do pagamento sobra fora do cache da cobrança, que é removido (`removeQueries`) ao encerrar.
14. **O CTA por forma.** `paymentCtaFor(method, amountLabel)` (`src/components/board-payment/cta/`) devolve rótulo, ícone e ação. Esta task registra o Pix: "Gerar Pix · {R$}" com `qr_code_2`. A 04 e a 05 registram as outras. Até lá, com outra forma marcada, o rodapé não tem CTA.

### Copy

Literal do canvas, salvo as **derivadas**, que precisam de confirmação do dev no review.

| Onde | Texto | Fonte |
|---|---|---|
| CTA | "Gerar Pix · {R$}" | canvas |
| Celular, cabeçalho | "Pagar com Pix" · "{loja} · Mesa {n}" | canvas |
| Celular, cartão | "Valor do Pix" · "Expira em {mm:ss}" · "Mostre o QR para pagar de outro celular" | canvas |
| Espera | "Aguardando pagamento…" · "A conta da mesa atualiza sozinha quando o Pix cair." (celular) / "A conta da mesa atualiza sozinha quando o pagamento cair — ninguém precisa avisar o garçom." (tablet) | canvas |
| Passos, celular | "Copie o código Pix abaixo" · "No app do seu banco, escolha Pix › Copia e cola" · "Confira o valor e confirme" | canvas |
| Passos, tablet | "Abra o app do seu banco" · "Escolha Pix › Ler QR code" · "Confira o valor e confirme" | canvas |
| Tablet em pé | "Mesa {n} · Pix" · "Cobrança gerada às {HH:mm}" · "Aponte a câmera do seu celular" | canvas |
| Ações | "Copiar código Pix" (celular) · "Copiar código em vez do QR" (em pé) · "Copiar código" (deitado) · "Trocar forma de pagamento" / "Trocar forma" (deitado) | canvas |
| Toast de cópia | "Código Pix copiado." / "Não foi possível copiar. Selecione o texto e copie à mão." | client, `PixCopyCode.tsx:12`, `use-copy-to-clipboard.ts:6` |
| Sem código | "Gerando o seu Pix…" / "Não conseguimos gerar o código do Pix." · "Tentar de novo" | **derivada** |
| Expirado | "Este Pix expirou" · "Gerar outro Pix · {R$}" | **derivada** (o client diz "Código Pix expirado") |
| Contagem em zero | "Confirmando com o banco…" | **derivada** |
| Saldo mudou | "A conta mudou: agora falta {R$}. Confira o valor e toque de novo." | **derivada** |
| Confirmação | "Pagamento confirmado" · "Recebemos o seu Pix. A conta da mesa já foi atualizada." · "Valor pago" · "Forma" · "No nome de" · "Confirmado às" · "Falta pagar na mesa" · "{R$ 0,00} · conta quitada" · "Ver a conta da mesa" · "Chamar garçom" | canvas, **sem** "e o garçom foi avisado" (decisão 10) |
| Nota da confirmação | tablet: "Este tablet é da mesa: nada do seu pagamento fica salvo aqui. Precisa de nota fiscal? Peça no caixa." · celular: "Precisa de nota fiscal? Peça no caixa." | canvas; a do celular é **derivada** |
| Nome (modo `pay`) | título da #47; corpo "Seu nome aparece na conta da mesa, junto do pagamento." (no tablet, mais "Ele não fica salvo neste tablet."); CTA "{rótulo do CTA}"; erro "Informe seu nome para pagar." | **derivada** |
| Trocar sem cancelar | "Não conseguimos cancelar o Pix anterior. Ele vale até {HH:mm}; se for pago, a conta mostra." | **derivada** |
| Cancelada pelo servidor | "A cobrança foi cancelada." | **derivada** |
| Falha ao gerar | toast "Não foi possível gerar o Pix." · ação "Tentar de novo" | **derivada** |
| Pix pendente na coluna | "Seu Pix de {R$} está aguardando pagamento." · "Ver o Pix" | **derivada** |

Recusa, pelo `refusal_reason` (derivadas da coluna "o que significa para o cliente" da #1763; a copy é do indoor):

| `refusal_reason` | Título | Linha de apoio |
|---|---|---|
| `declined` | O banco recusou o pagamento | Tente outro cartão ou outra forma de pagamento — nada foi cobrado. |
| `invalid_card_data` | Confira os dados do cartão | Algum dado não confere. Revise e tente de novo. |
| `card_not_accepted` | Este cartão não é aceito aqui | Use outro cartão ou outra forma de pagamento. |
| `not_authorized` | O pagamento não foi autorizado | A autorização não foi concluída no app do banco. Tente de novo ou escolha outra forma. |
| `unavailable` | Esta forma está indisponível | Escolha outra forma de pagamento ou chame o garçom. |
| `temporarily_unavailable` | Falha passageira | Tente de novo em instantes. |
| `unknown` (e fora do conjunto) | Não deu para concluir o pagamento | Tente outra forma de pagamento — nada foi cobrado. |

### Armadilhas

- **`board_payment_added` não é sinal de espera.** Ele chega quando o garçom lança dinheiro no PDV, não diz qual cobrança, e não vem no estouro de saldo (#1640). Um `if` com ele no handler desta task é o erro que a RN-08 corrigida proíbe.
- **O `pending` pode chegar antes do 201.** Por isso a leitura com teto da decisão 7.
- **`cancel_token` é segredo de posse** (RN-15 da 1609). Não vai para log, para o `/api/log` da #38, para a URL nem para o cache do React Query: o 201 é semeado no cache **sem** `cancel_token` e sem `amount_pending`.
- **Um `on` sem `off` pela referência** duplica reação. E `off('connect')` cego derruba o listener interno do `SocketStore`.
- **Dinheiro em centavos.** `charge.amount` e o `amount` do evento vão para `formatCents`.
- **A mutação offline nasce pausada.** CTA e "Trocar forma" ficam desabilitados com `useIsOffline()`.
- **O `qr_code_base64` pode ser data URI completa ou base64 nu** (`PixQrCard.tsx:76-86` @ `ceed49a9`). A moldura é branca nos dois esquemas, senão o app do banco não lê o QR no escuro.
- **`useMediaQuery` começa falso.** O lugar da espera é portal, então monta depois da hidratação. Sem isso, o celular pisca no tablet.
- **Duas tentativas ao mesmo tempo não existem neste aparelho.** Com uma pendente, o CTA não aparece (a espera, ou o aviso da coluna, ocupa o lugar). Duas pessoas pagando ao mesmo tempo é caso normal **entre aparelhos** (RN-03), e não no mesmo.

## Mudanças

### 1. Tipos

`src/types/board-payment.ts` (alterado, criado pela 01):

```ts
export type BoardChargeStatus = 'pending' | 'paid' | 'refused' | 'expired' | 'canceled';
export type BoardChargeRefusalReason =
  | 'declined' | 'invalid_card_data' | 'card_not_accepted' | 'not_authorized'
  | 'unavailable' | 'temporarily_unavailable' | 'unknown';

export interface BoardChargePix { copy_paste: string; qr_code_base64: string | null }

/** `GET /boardMovements/{id}/charges/{chargeId}` — delivery-api#1636/#1763. Valores em centavos. */
export interface BoardCharge {
  id: string;
  status: BoardChargeStatus | string; // valor desconhecido passa intacto (RN-10 da #66) e é relido
  amount: Cents;
  expires_at: string | null;
  refusal_reason: BoardChargeRefusalReason | string | null;
  pix?: BoardChargePix;
  redirect_url?: string;
}

/** O 201 de `POST /charges`: o objeto, mais o que só sai na criação. */
export interface CreatedBoardCharge extends BoardCharge { amount_pending: Cents; cancel_token: string }

export type ChargeInstrument =
  | { kind: 'pix'; channel: 'pix' }
  | { kind: 'card'; channel: PaymentChannel; token: string; brand?: string }   // 04 e 05
  | { kind: 'wallet'; channel: PaymentChannel; token?: string };              // 05

export interface CreateBoardChargeBody {
  amount: Cents;
  split_mode: 'full' | 'equal' | 'custom';
  person: string;
  instrument: ChargeInstrument;
}

/** `board.charge_updated` — delivery-socket-api#66 revisada. */
export interface BoardChargeUpdatedPayload {
  charge_id: string;
  status: BoardChargeStatus | string;
  amount: Cents;
  expires_at: string | null;
}
```

### 2. Serviço

`src/services/board-charge.ts` (novo):

- `boardChargeQueryKey(movementId, chargeId)` → `['board-charge', movementId, chargeId]`;
- `createBoardCharge(movementId, body, idempotencyKey): Promise<CreatedBoardCharge>`, com o header `Idempotency-Key`;
- `fetchBoardCharge(movementId, chargeId): Promise<BoardCharge>`;
- `cancelBoardCharge(movementId, chargeId, cancelToken): Promise<{ status: 200 | 202; charge: BoardCharge }>`;
- `isTerminalChargeStatus(status)`, `isBoardChargeUpdatedPayload(value)` e a guarda de payload, que confere `amount` inteiro e `status` e `id` em texto, como a 01 faz;
- o `readErrorCode` vem de `src/services/api-error-interceptor.ts` (#33), e não é recriado.

### 3. A máquina

`src/providers/board-charge/` (novos):

- `charge-attempt.ts` (puro): `ChargeAttempt`, `startAttempt`, `applyChargeStatus` (terminal final, repetição, `observedPaidAt` só com `isViewOpen`), `closeView`, `openView`;
- `charge-idempotency.ts` (puro): `nextIdempotencyKey(previous, content, lastOutcome)`, com a decisão 2, gerando por `randomUuid()` de `src/helpers/random-uuid.ts` (criado pela #46, decisão 2);
- `BoardChargeProvider.tsx` (`'use client'`): o estado, as mutações de criação e de cancelamento e a limpeza de cache ao encerrar. Expõe `useBoardCharge()`, que lança fora do provider:

  ```ts
  interface BoardChargeValue {
    attempt: ChargeAttempt | null;
    charge: BoardCharge | undefined;      // da query
    isCreating: boolean;
    isCanceling: boolean;
    start: (input: { channel: PaymentChannel; instrument: ChargeInstrument }) => Promise<void>; // decisão 3
    cancel: () => Promise<void>;          // decisão 11
    retryCode: () => void;                // decisão 7
    openView: () => void;
    closeView: () => void;
    dismiss: () => void;                  // encerra a tentativa terminal e limpa o cache
  }
  ```

- `use-board-charge-events.ts`: o listener da decisão 9, chamado pelo provider;
- `use-board-charge-query.ts`: a query da cobrança (decisões 7 e 8), habilitada só com tentativa;
- `index.ts`: o barrel.

`src/App.tsx` (alterado): um aninhamento, `<BoardChargeProvider>` logo dentro do `BoardPaymentProvider` da 01.

### 4. Nome de quem paga

- `src/components/person/PersonNameDialog.tsx` e `PersonNameForm.tsx` (alterados, criados pela #47): o modo `'pay'`, com a prop `confirmLabel`, o corpo e o erro da Copy.
- `src/components/board-payment/use-payer-name.ts` (novo): `resolvePayerName()` com a decisão 4. O nome do tablet não passa pelo `setPerson`.

### 5. As peças do Pix

`src/components/board-payment/pix/` (novos; portam ou adaptam pelo inventário):

- `use-countdown.ts`, `format-countdown.ts`, `PixExpiryPill.tsx` (sem o "expirado" em zero);
- `PixQrCard.tsx` (com `size` 150, 280 ou 420), `PixCopyCode.tsx`, `PixHowToPay.tsx`, `PixHowToPayStep.tsx`, `PixSpinner.tsx`;
- `pix-copy.ts` e `pix-metrics.ts` (medidas do canvas sem token: QR de 150/280/420, círculo de 120, respiros). Sem hex.

`src/hooks/use-copy-to-clipboard.ts` (novo): porta.

### 6. As três esperas e os estados do Pix

`src/components/board-payment/pix/` (novos):

- `PixWaitingPhone.tsx`: o artboard do celular. O CTA fixo de copiar é o primário (RF-09), e o QR fica no cartão do valor, como no canvas;
- `PixWaitingFullScreen.tsx`: o artboard do tablet em pé;
- `PixWaitingPanel.tsx`: o tablet deitado, numa coluna de 540;
- `PixCodePending.tsx`: "Gerando o seu Pix…" e a falha da decisão 7;
- `PixExpired.tsx`: a decisão 12.

### 7. Lugar, aviso e desfechos

- `src/components/board-payment/steps/PaymentStepHost.tsx` e `PaymentFullScreen.tsx` (novos): a decisão 5.
- `src/components/board-payment/steps/PendingChargeNotice.tsx` (novo): o aviso da coluna.
- `src/components/board-payment/outcome/` (novos): `PaymentConfirmed.tsx`, `ChargeRefused.tsx`, `refusal-copy.ts` (a tabela de recusa), `outcome-copy.ts` e `outcome-metrics.ts`. O "Chamar garçom" da confirmação é `<ConnectedWaiterCallButton variant="ghost" />` (#59).
- `src/components/waiter/WaiterCallButton.tsx` e `ConnectedWaiterCallButton.tsx` (alterados, da #59 e da #60): `variant?: 'neutral' | 'ghost'`, `neutral` por default, repassado ao `Button`. Só a aparência: o estado continua o do `useWaiterCall()`.
- `BoardPaymentPage.tsx`, `BoardPaymentSheet.tsx` e `BoardPaymentColumn.tsx` (alterados, criados pela 01): com tentativa, cedem o lugar ao `PaymentStepHost`.

### 8. CTA

`src/components/board-payment/cta/payment-cta.ts` e `PaymentCta.tsx` (novos): a decisão 14, montados no lugar do CTA do `BoardPaymentFooter` (01 e 02).

## Testes

Não há suíte automatizada.

**Estáticos:**

1. `npx next typegen` e `npx tsc --noEmit` sem erros.
2. `npx eslint src app scripts` sem erros novos.
3. `yarn build` com as vars de restaurante conclui.
4. `grep -rn "board_payment_added" src/providers/board-charge src/components/board-payment` não encontra nada.
5. `grep -rn "localStorage\|sessionStorage" src/providers/board-charge src/components/board-payment` não encontra nada (o storage é da 06).
6. `grep -rn "\.on(" src/providers/board-charge` e `grep -rn "\.off(" src/providers/board-charge` dão o mesmo número de linhas, com os mesmos eventos.
7. `grep -rn "cancel_token" src | grep -v "types/board-payment.ts\|services/board-charge.ts\|providers/board-charge"` não encontra nada.

**No navegador.** A base tem a 01, a 02, a #47, a #53, a #58 e a #59, mais uma movimentação aberta. As rotas de cobrança ainda não existem, então as respostas vêm do "Override content" do DevTools, como na 01: o `payment-options` da fixture A da 01, um 201 de `POST /charges` e o `GET` da cobrança, trocado à mão entre os passos.

As fixtures:

- **201 sem código:** `{ "id": "7f3e2d1c-0b9a-4c8d-8e7f-6a5b4c3d2e1f", "status": "pending", "amount": 9543, "expires_at": null, "refusal_reason": null, "amount_pending": 9543, "cancel_token": "<64 hex>" }`;
- **GET com código:** o mesmo, sem `amount_pending` e `cancel_token`, com `expires_at` 10 minutos à frente e `pix: { copy_paste: "00020101…", qr_code_base64: "data:image/png;base64,…" }` (um PNG de QR qualquer);
- **GET pago:** `status: "paid"`;
- **GET recusado:** `status: "refused"`, `refusal_reason: "declined"`;
- **GET com motivo desconhecido:** `refusal_reason: "xyz"`.

1. **Dois toques, 390 × 844.** Marcar o Pix e tocar duas vezes em "Gerar Pix · R$ 95,43". **Observar:** **um** `POST`, com `Idempotency-Key` e o corpo `{ amount: 9543, split_mode: "full", person, instrument: { kind: "pix", channel: "pix" } }`. Sem nome salvo, o diálogo de nome abre antes, no modo `pay`.
2. **Retry de rede.** Bloquear `*/charges` (Request blocking), tocar, ver o toast e desbloquear. "Tentar de novo" sai com **a mesma** chave. Com um 422 no override e um novo toque, sai uma chave nova.
3. **Saldo mudou.** Com o override de `payment-options` trocado para `amount_due: 18543` entre a tela e o toque, tocar. **Observar:** nenhum `POST`, o aviso "A conta mudou: agora falta R$ 125,43…" e o CTA atualizado.
4. **Sem código.** Com o 201 sem código e o `GET` ainda sem `pix`, **observar** "Gerando o seu Pix…" e as leituras em 2, 4, 8 e 16 s. Trocar o `GET` para o com código: o QR e a contagem aparecem.
5. **Celular.** **Observar:** o artboard do celular, com "Copiar código Pix" fixo embaixo. Tocar: o toast "Código Pix copiado." e o código na área de transferência.
6. **Saída pelo GET, voltando do banco.** Trocar o override para o pago, ir para outra aba e voltar. **Observar:** a releitura no foco e a confirmação, com "Confirmado às" e o "Falta pagar na mesa" da releitura de `payment-options`. Com a releitura dando `amount_paid: 15543`: "R$ 0,00 · conta quitada".
7. **`board_payment_added` não tira da espera.** Com um Pix na espera (override com código), registrar um pagamento em dinheiro no PDV para a mesma mesa. **Observar:** a conta ao fundo atualiza (#58), e a espera continua.
8. **Tablet em pé, 820 × 1180.** Gerar. **Observar:** o `Sheet` fecha, e a tela cheia mostra o QR de 420, "Aponte a câmera do seu celular" e o "Copiar código em vez do QR". Com o nome pedido de novo e o campo vazio, mesmo com nome salvo na sacola. Fechar: volta para `/board` e nenhum cancelamento sai. "Pagar conta" de novo mostra a mesma espera.
9. **Tablet deitado, 1180 × 820.** Gerar pela coluna. **Observar:** o painel de 540 sobre a conta. Fechar: a coluna mostra "Seu Pix de R$ 95,43 está aguardando pagamento." com "Ver o Pix".
10. **Trocar forma.** Na espera, tocar "Trocar forma de pagamento". **Observar:** **um** `POST …/cancel` com `{ cancel_token }`. Com 202 no override, a volta ao formulário com o valor mantido. Com 409 `board_charge_already_paid`, a confirmação. Com 403, a volta e o toast.
11. **Contagem.** Com `expires_at` 20 s à frente, **observar** a pílula contando e, em zero, um `GET`, "Confirmando com o banco…" e as releituras em 5, 15 e 30 s. Com o `GET` dando `expired`: "Este Pix expirou" com "Gerar outro Pix · R$ 95,43", que faz um `POST` novo com chave nova, sem pedir o nome.
12. **Recusa.** Override recusado: "O banco recusou o pagamento". Override com motivo desconhecido: a frase de `unknown`.
13. **Offline.** Na espera, Network → Offline. **Observar:** "Trocar forma" desabilitado e nenhuma requisição presa. Voltando a rede, uma releitura.
14. **Navegar e voltar.** Com a espera aberta, ir para o cardápio e voltar a `/board/payment`. **Observar:** a mesma espera, sem `POST` novo.
15. **Socket** (quando a delivery-socket-api#66 e a #1639 estiverem no ambiente): pagar um Pix de sandbox e **observar** o `board.charge_updated` no frame do WebSocket e a saída da espera sem `GET` de foco. Num segundo aparelho na mesma mesa, o evento só relê `payment-options`.

## Critérios de aceitação

- [ ] O `POST /charges` sai com `{ amount, split_mode, person, instrument: { kind: "pix", channel: "pix" } }` e `Idempotency-Key`. Dois toques criam uma cobrança, e o retry de rede, de 5xx ou de `idempotency_key_in_flight` reusa a chave.
- [ ] O saldo é relido antes do `POST`, e um valor que mudou não é cobrado sem o cliente ver.
- [ ] No celular o nome é o da sacola (pedido e gravado se faltar); no tablet é pedido a cada pagamento, vazio, e não é gravado.
- [ ] O aparelho sai da espera só por `board.charge_updated` com o próprio `charge_id` ou pelo `GET` dele. Um `board_payment_added` não muda a espera.
- [ ] Evento repetido não reage duas vezes, e `pending` depois de terminal é ignorado.
- [ ] Sem `pix` no 201, a tela lê o `GET` no `pending` próprio e na leitura com teto de 2, 4, 8 e 16 s, e não faz polling além disso.
- [ ] A query da cobrança relê ao voltar o foco e no `connect`. Contagem em zero relê, e a tela nunca declara expirado por conta própria.
- [ ] Celular com o copia e cola como CTA fixo; tablet em pé com o QR de 420 em tela cheia; tablet deitado com o painel de 540. Fechar a espera não cancela, e abrir de novo a retoma.
- [ ] "Trocar forma" faz um `POST …/cancel` com `{ cancel_token }` e trata 202, 200, 409, 403, 404, 422 e 429 pela tabela da decisão 11.
- [ ] A confirmação mostra "Falta pagar na mesa" da releitura, com "conta quitada" só em zero. "Confirmado às" só aparece com a hora vista ao vivo, e "e o garçom foi avisado" não aparece.
- [ ] A recusa usa a frase do `refusal_reason`, com a de `unknown` para motivo fora do conjunto. Expirado oferece gerar outro.
- [ ] Um `on` e um `off` pela referência para `board.charge_updated` e para `connect`. Nenhum `SocketStore` novo e nenhum `subscribe_channel` nesta task.
- [ ] Nada desta task grava em `localStorage` ou em `sessionStorage`, e o `cancel_token` não aparece em cache, log ou URL.
- [ ] Sem hex, sem `moneyFormat` e sem arquivo alterado em `src/theme/`, `src/components/ui/` ou `src/fonts/`.
- [ ] `npx tsc --noEmit`, o lint e o `yarn build` passam.

## Fora de escopo

- **O cartão:** 04, que registra o CTA e o passo dele na máquina daqui.
- **As carteiras:** 05.
- **Guardar a tentativa em `sessionStorage`** e retomá-la depois do reload ou do descarte da aba, e o desfecho descoberto na volta: 06.
- **As recusas da criação por status** (422 de saldo e de loja sem canal, 404, 409 e 429), com a copy própria de cada uma: 06. Aqui elas caem no toast genérico de falha ao gerar.
- **A passagem para o estado de conta paga** na conta (a coluna do tablet deitado virando o bloco de encerramento): 06, com a conta paga do celular da #57 e o encerramento do tablet deitado da #60.
- **Chamar o garçom:** #59. Aqui só se monta o `ConnectedWaiterCallButton` de lá, com a variante `ghost`.
- **O socket do `/board`**, a inscrição na sala e a invalidação pelos cinco eventos da conta: #58.
- **Corrigir o `PixPanel/README.md`** do design system (RN-08): follow-up, fora da pasta da #24.
- **Comprovante e nota fiscal:** fora do escopo da spec (a #1466 é do PDV).

## Implementação

**Concluída em:** 2026-12-02 (código e checagens estáticas; falta o roteiro no navegador, que o orquestrador faz)

### Camadas tocadas

- **Tipos:** `src/types/board-payment.ts` (cobrança, motivo da recusa, `ChargeInstrument`, corpo do `POST`, payload do evento).
- **Serviço:** `src/services/board-charge.ts` (`boardChargeQueryKey`, `createBoardCharge`, `fetchBoardCharge`, `cancelBoardCharge`, guardas, `toCachedCharge`, `isChargeKeyReusable`, `readRetryAfterMs`, `classifyCancelFailure`).
- **Máquina:** `src/providers/board-charge/` (`charge-attempt.ts`, `charge-idempotency.ts`, `BoardChargeProvider.tsx`, `use-board-charge-query.ts`, `use-board-charge-events.ts`, `use-charge-safety-net.ts`, `charge-messages.ts`, `index.ts`); `src/App.tsx` (`BoardChargeProvider` dentro do `BoardPaymentProvider`, e o `PaymentStepHost` ao lado do `AppShell`).
- **Estado do valor (da 02):** `BoardPaymentProvider` (`amountAttemptCount`, no lugar do booleano), `AmountChoiceSection` (foco no campo), `use-resolved-amount.ts` (`computeResolvedAmount` puro).
- **Nome de quem paga:** `PersonNameDialog` e `PersonNameForm` (modo `pay`), `use-payer-name.tsx`.
- **Peças do Pix:** `pix/` (`pix-metrics`, `pix-copy`, `format-countdown`, `use-countdown`, `PixExpiryPill`, `PixQrCard`, `PixCopyButton`, `PixHowToPay`, `PixHowToPayStep`, `PixSpinner`, `PixWaitingNote`, `PixWaitingPhone`, `PixWaitingFullScreen`, `PixWaitingPanel`, `PixCodePending`, `PixExpired`); `src/hooks/use-copy-to-clipboard.ts`.
- **Lugar e aviso:** `steps/` (`charge-step.ts`, `StepFrame`, `ChargeStepContent`, `PhoneChargeStep`, `PaymentFullScreen`, `PaymentPanel`, `PaymentStepHost`, `PendingChargeNotice`, `SwitchMethodButton`); `BoardPaymentPage`, `BoardPaymentSheet`, `BoardPaymentColumn` e `BoardPaymentRoute` ceder o lugar.
- **Desfechos:** `outcome/` (`PaymentConfirmed`, `ChargeRefused`, `OutcomeHeading`, `OutcomeActions`, `ReceiptRow`, `RemainingValue`, `refusal-copy`, `outcome-copy`, `outcome-metrics`).
- **CTA:** `cta/` (`payment-cta.ts`, `PaymentCta.tsx`, `use-start-charge.ts`); `BoardPaymentFooter` monta o CTA no lugar dele.
- **Garçom:** `ConnectedWaiterCallButton` sem alteração (a confirmação usa o `neutral`, o default).

### Contratos consumidos

- `POST /boardMovements/{id}/charges`, com `Idempotency-Key`, corpo `{ amount, split_mode, person, instrument: { kind: 'pix', channel: 'pix' } }`. A resposta é lida e validada (`id`, `status`, `amount` inteiro, `cancel_token`); o 201 é semeado no cache **sem** `cancel_token` e sem `amount_pending`.
- `GET /boardMovements/{id}/charges/{chargeId}` e `POST …/cancel` com `{ cancel_token }` (200 e 202; 409 `board_charge_already_paid`, 403, 404, 422, 429 pela tabela da decisão 11).
- Socket `/board`, `board.charge_updated` `{ charge_id, status, amount, expires_at }`, pelo `useBoardSocket()` da #58. Nenhum `SocketStore` novo, nenhum `subscribe_channel`.
- `payment-options` (releitura com `staleTime: 0` antes do `POST` e depois do `paid`).
- Nada foi medido contra a api real: ela não implementa as rotas ainda. Nenhuma divergência entre as duas specs foi encontrada.

### Variáveis de ambiente novas

- Nenhuma.

### Decisões que tomei por conta própria

1. **A decisão aberta pela 02 (repetir a tentativa bloqueada):** escolhi **levar o foco ao campo**, como a #43 faz. O provider conta tentativas (`amountAttemptCount`, `isAmountAttempted` virou derivado dele) e a `AmountChoiceSection` foca o campo a cada tentativa nova; a montagem não conta, para o giro do tablet não abrir o teclado. A região viva continua anunciando só na primeira tentativa e quando o texto muda.
2. **`start` devolve um resultado** (`created`, `invalid`, `balance_changed`, `failed`) em vez de `Promise<void>`, e recebe `person`, `shownAmount` e `resolve`. A validação do valor e o nome ficam no CTA (passos 1 e 2 da decisão 3), a releitura e o `POST` ficam no provider (3 e 4), e os toasts ficam em `useStartCharge`. O `resolve` é a escolha do cliente resolvida de novo contra o saldo relido (`computeResolvedAmount`).
3. **`applyChargeStatus(attempt, status, now)` sem `source`** (a origem não muda nenhuma regra) e **`nextIdempotencyKey(previous, content)`** com o desfecho dentro do registro (`pending | unresolved | settled`), não como terceiro argumento.
4. **Criação por `async` direto, não por `useMutation`.** O CTA offline já nem habilita, e a trava contra o duplo toque é um `ref` mais o `loading` do botão. O 409 em voo espera o `Retry-After` (teto de 5 s, 1 s sem o cabeçalho) e repete uma vez, com a mesma chave. `InvalidBoardChargeError` (201 fora do contrato) conta como "pode ter nascido" e reaproveita a chave.
5. **Intervalos do Pix sem código:** 2, 4, 8 e 16 s **entre** as leituras, depois de cada leitura terminar. A contagem em zero relê em +0, +5, +15 e +30 s.
6. **Leitura extra na criação:** a troca de chave da query faz uma leitura logo depois do 201 (o TanStack ignora o `refetchOnMount: false` na troca de chave com dado velho). É inofensiva, e dá ao Pix sem código a chance de já vir no `GET`.
7. **"Falta pagar na mesa" mostra skeleton** enquanto `payment-options` está em `isFetching` (ou ainda sem dado). Se a leitura falha e não há dado, a linha mostra "—". Não comparo `dataUpdatedAt` com o momento do `paid`.
8. **Quem fecha a espera:** fechar uma espera **pendente** só oculta (`isViewOpen: false`). Fechar um **desfecho** (confirmação, recusa, expiração) encerra a tentativa. Um desfecho que chega com a espera fechada **reabre** a espera, se o cliente está na conta (ou em `/board/payment`), porque não há outro jeito de ele saber. Sair do lugar em que a espera aparece a fecha sem cancelar. Isso mora no `PaymentStepHost`.
9. **Lugar do celular:** a própria página de `/board/payment` troca o conteúdo (`PhoneChargeStep`). Como a página fica escondida por CSS no tablet, o DOM do passo do celular também existe, escondido, nele. O `PaymentStepHost` só monta os portais dos tablets (tela cheia em pé, `Overlay` deitado), depois da hidratação.
10. **`PaymentFullScreen` com `aria-label`** ("Pagar com Pix") em vez de `aria-labelledby`: a confirmação não tem cabeçalho, e o título dela é o `h1` do desfecho. O painel de 540 deitado usa o `header` do `Overlay`. No tablet deitado, o `Overlay` vira `Sheet` abaixo de 1024 (comportamento do primitivo).
11. **Sem `qr_code_base64`** o cartão mostra "Este Pix veio sem QR. Use o código copia e cola." (**derivada**), e o botão de copiar segue na tela.
12. **Nomes de botão vs. canvas:** o canvas chama de `ghost` os botões **com borda** ("Copiar código em vez do QR", "Copiar código", "Trocar forma", "Chamar garçom"); no DS isso é `neutral`, e usei `neutral` em todos (a variante `ghost` do `WaiterCallButton` que a task pedia **não foi criada**, por decisão do dev no review). "Trocar forma de pagamento" (texto) é o `ghost` do DS.
13. **Pílula de expiração e selos** usam `toneOnCard.badge.open` (amarelo), `paidTile` (verde) e `expiredPill` (vermelho), não hex. O spinner usa `primary.main` (o canvas usa a marca; o `info` do README não existe como token no tema).
14. **Cartão e carteiras:** `paymentCtaFor` devolve `null` para eles, e o rodapé fica sem CTA. `paymentCtaForChannel` serve às telas de desfecho, que partem da tentativa e não do formulário.
15. **"Gerar outro" e "Tentar de novo"** chamam `start` com a tentativa terminal ainda de pé (o provider a substitui), para a tela não piscar o formulário. Se o saldo mudou ou o valor deixou de valer, a tentativa é encerrada, o formulário volta com o valor novo, e o toast "A conta mudou…" avisa.
16. **Toasts do cancelamento** além da copy da task: "Não conseguimos cancelar o Pix agora." com "Tentar de novo" (429, 5xx, rede), e a variante sem hora quando a cobrança não tem `expires_at` (**derivadas**).
17. **Dedupe do evento:** guarda `(charge_id, status)` e os `charge_id` terminais já vistos, limpos ao trocar de mesa e a cada 200 entradas. Um `pending` próprio que chegue antes do 201 cai no ramo "outra cobrança" e só invalida `payment-options`; a leitura com teto cobre.

### Correções do review e do navegador

- **Toasts do pagamento ancorados no pé** (`providers/board-charge/payment-toast.ts`): o `BoardPaymentFooter` (celular, folha e coluna) e o pé do `StepFrame` (celular na espera, tela cheia, `Overlay`) registram a âncora, e todo toast do fluxo (cópia, falha ao gerar, saldo mudou, cancelamento, `canceled` do servidor) usa a visível. Os que vêm logo depois de encerrar a tentativa esperam o commit (`setTimeout 0`), porque o pé muda nele.
- **Resposta do cancelamento depois do terminal:** o `dismiss()`, o toast de falha e os ramos `rejected` e `not_found` só valem se a tentativa ainda é a mesma e continua pendente. Um `paid` que chegou com o pedido em voo não é apagado.
- **"Trocar forma" com Pix já encerrado** (expirado, recusado) só encerra a tentativa, sem `POST /cancel`.
- **Cópia que falha:** o código aparece num campo selecionável (`PixCopyCode`) acima do botão, e o toast aponta para ele. O `textarea` de reserva entra no diálogo de quem copiou.
- **Sem piscar o formulário:** "Ver a conta da mesa" e o fechar da espera navegam com `replace` e só encerram a tentativa quando a rota de pagamento sai (`use-leave-to-board.ts`, resolvido pelo `PaymentStepHost`).
- **Recusa:** com a leitura em curso e o motivo ainda nulo, título e frase são skeleton.
- **CTA offline:** o `PaymentCta` fica montado e desabilitado (o diálogo de nome não desmonta), e a frase de offline vem abaixo dele.
- **`start` devolve `ignored`** quando há criação em voo ou tentativa pendente, e a tela não mostra toast.
- **Contagem:** o resto é lido do relógio a cada render, e um aviso no instante do vencimento força o render do zero. A pílula não mostra mais "00:01" depois do `expires_at`. Os tiques seguem a cada 1 s a partir da montagem, sem alinhar ao segundo do relógio (o texto pode estar até 1 s atrás); não alinhei.
- Nits: literais para métricas, guard no lugar do `as`, comentários sem número de task, `role="status"` só no texto de `PixCodePending`, métricas sem uso removidas.
- **Copy derivada nova ou mudada:** toast "Não foi possível copiar. Selecione o código na tela e copie à mão." (mudou), rótulo acessível do campo "Código Pix copia e cola" (novo), "Chamar garçom" sem moldura de marca (neutro, como o canvas).
- **Sem criação pausada offline:** `start` recusa na hora com `!onlineManager.isOnline()` (resultado `failed`, com o toast de falha), a releitura do saldo usa `networkMode: 'always'` e o confirmar do `PersonNameDialog` no modo `pay` fica desabilitado offline. O `PaymentCta` não passa do `startCharge` com a rede caída, porque o `start` o recusa.
- **Campo do código no `Overlay` deitado:** o `PixCopyButton` aceita `onCopyResult`, e o `PixWaitingPanel` monta o `PixCopyCode` acima da linha de ações, fora dela. Nos pés em coluna o campo continua acima do botão.
- **Âncora do toast:** o pé é registrado em `useLayoutEffect`, dentro do commit; `usePaymentToast` (`show`, `showAfterRender`, `dismiss`) concentra a âncora. `useCopyToClipboard` recebe o `notify` e não conhece o provider.
- **Toast sob o `Modal`:** a mensagem do toast é espelhada num `VisuallyHidden role="status"` (`PaymentToastAnnouncer`) dentro da folha, da tela cheia e do `Overlay`. Não existe no celular nem na coluna, onde o toast não está sob modal.
- **Toast da fase anterior:** o `dismiss` do `useToast` do DS (`{ show, dismiss }`) é chamado de forma **síncrona dentro do `commit()`** quando a tentativa muda de `chargeId`, de `status`, ou nasce ou termina. Não é efeito: o efeito passivo podia rodar depois do `setTimeout(0)` do toast que o próprio desfecho mostra e apagá-lo. Isso cobre também a criação, que fecha o toast anterior ainda no ar. O anúncio espelhado tem geração: o `dismiss` o limpa, e os timers de um anúncio velho não escrevem por cima do novo.
- **Sem rede:** `start` devolve `offline`, e a tela mostra a frase `payOffline` (a que já existe) no toast; o diálogo de nome no modo `pay` mostra a mesma frase quando o confirmar está bloqueado. O estado `isFailed` do `PixCopyButton` só vale sem `onCopyResult`.
- **`already_paid`** só aplica o `paid` se a tentativa ainda é a mesma.
- **Ajustes finais:** (1) `usePaymentToastAnchor` também chama o `useRestoredToastAnchor` do `ConnectivityProvider`, e o pé do pagamento fica nas duas listas, para o "conexão restabelecida" subir dele. Unificar as duas listas num módulo só é follow-up (o registro da conectividade é privado do provider). (2) A linha `payOffline` do diálogo de nome fica sempre montada (`role="status"`), só com o texto trocado, e vazia desfaz o intervalo do `gap`. (3) A frase mora em `src/helpers/pay-offline-copy.ts`, e `attendanceCopy.payOffline`, o `PersonNameForm` e o `useStartCharge` a importam de lá, sem cruzar áreas.
- **Limite conhecido:** quando a cópia falha, o campo do código aumenta o pé depois de o toast ter sido medido, e o toast pode encostar nele até a próxima medida.

### Diferenças entre o texto da task e o código

- `start` tem outra assinatura e devolve resultado (decisão 2); `applyChargeStatus` e `nextIdempotencyKey` têm outra forma (decisão 3).
- `PixCopyCode` virou `PixCopyButton`: o canvas não mostra o código na tela, só o botão que o copia.
- `BoardPaymentFooter` ganhou `placement` e `methods`, e o `BoardPaymentSheet` e a coluna passam a montar o rodapé também no estado `form`, não só offline.
- `computeResolvedAmount` (puro) saiu do hook `useResolvedAmount`, para o provider ter o saldo relido resolvido sem React.
- A rota de fechar a tela cheia usa `router.replace(BOARD_ROUTE)`, como a folha.

### Verificação estática

- `npx next typegen && npx tsc --noEmit`: sem erros.
- `npx eslint src app scripts`: sem erros (formatei só os arquivos novos e os que alterei).
- `next build` com as vars de restaurante, **numa cópia em `/tmp`** (o dev server da 3468 usa o `.next` do checkout): conclui, `/board/payment` na lista (1.76 kB).
- Greps da task: `board_payment_added` em `providers/board-charge` e `components/board-payment`: nada. `localStorage` e `sessionStorage` nos dois: nada. `.on(` e `.off(` em `providers/board-charge`: 2 e 2, `board.charge_updated` e `connect`, pela referência. `cancel_token` fora de `types/board-payment.ts`, `services/board-charge.ts` e `providers/board-charge`: nada. Hex, `console`, `toFixed`, `moneyFormat`, `any` e `sx` nos arquivos novos: nada. `git status` limpo em `src/theme/`, `src/components/ui/` e `src/fonts/`.

### Como testar

1. `yarn dev` (porta 3468), movimentação aberta, `/board/payment?session=<uuid>`, com o "Override content" das fixtures da seção "Testes" (`payment-options` da fixture A, 201 sem código, `GET` com código, pago, recusado, motivo desconhecido).
2. Seguir os 15 passos de "Testes", nos três formatos: 390 × 844, 820 × 1180 (tela cheia) e 1180 × 820 (`Overlay` de 540 e aviso na coluna).
3. O passo 7 (`board_payment_added`) precisa de um pagamento em dinheiro lançado no PDV com um Pix na espera, e o 15 precisa da socket-api#66 no ambiente.

### Validação no navegador

2026-12-02. O dev server rodou na porta 3468 contra a API local, com a mesa 005 aberta, nos três formatos: 390 × 844, 820 × 1180 e 1180 × 820.

**Como foi montado:**
- As rotas de cobrança ainda não existem na API publicada. As respostas foram servidas pelo Playwright, como o "Override content" do DevTools, sem mock no código, e cada requisição foi registrada com a `Idempotency-Key` e o corpo.
- **O socket é real:** a delivery-socket-api da feature 66 rodou localmente na 3030, com env de teste, e os eventos foram emitidos pela rota HTTP dela.

**Os 15 passos:**
1. Dois toques fazem **um** `POST`, com a `Idempotency-Key` e o corpo `{ amount: 9543, split_mode: "full", person: "Ana", instrument: { kind: "pix", channel: "pix" } }`. Sem nome salvo, o diálogo `pay` abre vazio. ✓
2. Rede bloqueada:
   - o toast "Não foi possível gerar o Pix." aparece com "Tentar de novo", que sai com a **mesma** chave;
   - depois de um 422, o toque seguinte sai com chave nova. ✓
3. Saldo mudado: nenhum `POST`, o aviso "A conta mudou: agora falta R$ 125,43…" e o CTA com R$ 125,43. ✓
4. Sem código: "Gerando o seu Pix…" e as leituras em +0,1 (a da troca de chave), +2, +6 e +14 s. Com o código, aparecem o QR e a contagem. ✓
5. Celular: o CTA fixo "Copiar código Pix" mostra o toast, e a área de transferência recebe o código. ✓
6. O foco faz **um** `GET` e mostra a confirmação, com "Confirmado às", "R$ 0,00 · conta quitada" e sem "o garçom foi avisado". ✓
7. `board_payment_added` pelo socket não tira da espera, e não há `GET` de cobrança. ✓
8. Tablet em pé:
   - tela cheia de 820 × 1180, com moldura do QR de 420;
   - o nome vem vazio mesmo com nome salvo;
   - fechar volta para `/board` sem cancelar;
   - "Pagar conta" retoma a mesma espera. ✓
9. Tablet deitado: `Overlay` de 540. Fechar mostra "Seu Pix de R$ 95,43 está aguardando pagamento." com "Ver o Pix", que reabre. ✓
10. "Trocar forma" faz **um** `POST …/cancel` com `{ cancel_token }`:
    - 202 volta ao formulário com "Dividir" mantido;
    - 409 vai para a confirmação;
    - 403 volta com o toast da hora. ✓
11. Contagem:
    - em zero, "Confirmando com o banco…", com releituras em +0, +5, +15 e +30 s;
    - o `expired` mostra "Este Pix expirou" e "Gerar outro Pix · R$ 95,43", com chave nova e sem pedir o nome. ✓
12. Recusa:
    - `declined` mostra "O banco recusou o pagamento";
    - um motivo fora do conjunto mostra "Não deu para concluir o pagamento", que não pisca antes da frase certa quando o `GET` atrasa. ✓
13. Offline:
    - "Trocar forma" fica desabilitado, e a volta da rede faz uma releitura de `payment-options` e da cobrança;
    - no diálogo `pay` aberto, o confirmar fica desabilitado, a frase offline aparece, e nenhum `POST` sai depois da volta. ✓
14. Navegar pelas abas (cardápio e conta) e voltar mantém a mesma espera, sem `POST` novo. ✓
15. Socket:
    - `board.charge_updated` `paid` da própria cobrança mostra a confirmação sem `GET`;
    - o de outra cobrança é ignorado;
    - `pending` depois de terminal é ignorado;
    - um segundo aparelho em `/board/payment` só relê `payment-options`. ✓

**Além do roteiro:**
- Giro de em pé para deitado com a espera aberta: o `Overlay` de 540 continua, sem `POST`.
- O 202 do cancelamento com 3 s de atraso e o `paid` do socket no meio mantêm a confirmação. O Pix expirado não faz `POST /cancel`.
- Toasts:
  - nenhum cobre o CTA nem o "Trocar forma" nos três formatos (`elementFromPoint` nos centros), inclusive o "Conexão restabelecida" durante a espera;
  - o toast de cópia some quando a confirmação chega;
  - com a CPU a 6x, o toast do 403 e o "A conta mudou" sobrevivem ao fim da tentativa, e a cópia não é anunciada por cima da confirmação.
- Anúncio espelhado (`role="status"`) no `Sheet`, na tela cheia e no `Overlay`, e ausente no celular.
- Cópia que falha: um textarea readonly com "Código Pix copia e cola". No tablet deitado ele fica acima das ações, e os botões mantêm 44 px.
- Diálogo de nome online sem espaço sobrando: a região vazia tem altura 0 e o intervalo segue o `sheetGap` de 14.

**Evidência:**
- vídeos `63-pagamento-pix-celular.mp4`, `63-pagamento-pix-tablet-pe.mp4` e `63-pagamento-pix-tablet-deitado.mp4`, e o combinado `63-pagamento-pix-celular-e-tablet.mp4`;
- prints `63-*` e `63-r2..r5-*`.

### O que NÃO foi verificado

- **Pix de sandbox de ponta a ponta:** as rotas da API (#1636, #1637 e #1639) ainda não estão publicadas.
- **Leitor de tela real:** a região viva e o anúncio espelhado foram conferidos no DOM.
- **Cópia por `http://` em rede local num aparelho de verdade.**
- **Copy derivada:** precisa do aval do dev no PR.

## Branch

`task/63-board-pix-charge-wait`, cortada de `task/62-board-payment-amount-choice` (7161417, PR #104) em 2026-12-02, no checkout principal. A #47 está na base.

## Follow-ups identificados em review

- **(06) O `PaymentStepHost` fecha a espera antes de o `useMediaQuery` acordar.** O efeito que chama `closeView` quando `!isVisibleRoute` roda no primeiro render com `isTablet` falso, e para o tablet `/board` só conta como lugar visível depois da hidratação. Hoje não aparece porque nenhuma tentativa existe no boot. Com a retomada da 06, uma tentativa restaurada no tablet em `/board` nasce com a espera fechada. O efeito tem de esperar o formato resolvido.
- **(06) `start` engole o erro.** `StartChargeResult` `failed` junta tudo: mesa nula, criação em voo, falha da releitura e o `POST` recusado, e o erro (com o `internal_code`) se perde. As recusas por status da 06 precisam dele. O `failed` também volta para o toque que cai na trava `isCreatingRef`, que deveria ser ignorado e não virar toast de falha.
- **(04) A chave não conhece o instrumento.** `ChargeContent` é `{ amount, split_mode, person, channel }`. Com cartão, o token do coletor é de uso único: um retry depois de "sem resposta" reaproveita a chave com outro `instrument.token`, e a api responde 422 `idempotency_key_payload_mismatch`. A 04 decide se o retry reusa o token ou se ele entra no conteúdo.
- **Design system:** corrigir o `design-system/components/PixPanel/README.md` para a RN-08 (só a própria cobrança tira da espera), fora da pasta da #24.
- **Acessibilidade das transições:** a passagem da espera para confirmação, recusa ou expiração não é anunciada e não move o foco. O `role="status"` de `PixWaitingNote` nunca muda de texto, ele desmonta. Verificar com leitor de tela e decidir entre foco no `h1` do desfecho e região viva estável.
- **(DS, no `delivery-client`) `Toast` sob `Modal` fica `aria-hidden`.** O `Viewport` do `Toast` renderiza dentro do `ToastProvider` (`src/components/ui/Toast.tsx:346`), irmão do portal do `Modal`. O MUI o marca `aria-hidden` e o focus trap não deixa o `Tab` chegar à ação. Isso vale para o `Sheet`, para a tela cheia e para o `Overlay`. O leitor de tela não anuncia "Não foi possível gerar o Pix.", "Não conseguimos cancelar o Pix agora." nem "Código Pix copiado.". A ação de reserva existe nos três: o CTA repete com a mesma chave, "Trocar forma" repete o cancelamento e o campo do código aparece na falha da cópia. A correção é do primitivo: um `container`, ou o portal para o `Modal` do topo. Enquanto ela não vier, dá para espelhar a mensagem num `VisuallyHidden` com `role="status"` dentro do pé ativo, sem tocar em `src/components/ui/`. O precedente é o `ProductSheetDialog`, que mostra toast com a folha aberta.
- **Dois registros de âncora de toast.** O `payment-toast.ts` criou um `Set` próprio, mas já existe o `useRestoredToastAnchor` no `ConnectivityProvider`, que a sacola usa. Os pés do pagamento (o rodapé do formulário e o `StepFrame` da espera) só entram no primeiro. Por isso o "Conexão restabelecida" sobe da borda do viewport e cobre por alguns segundos "Copiar código Pix" e "Trocar forma" quando a rede volta na espera do celular. Correção mínima: o `usePaymentToastAnchor` também chama `useRestoredToastAnchor(anchorRef)`. O certo é um registro só.
- **(#47/#38, pré-existente) "Conexão restabelecida" cobre o confirmar do `PersonNameDialog` no celular.** O diálogo não registra âncora, e o toast global cai na borda do viewport por cima do botão. Visto na #63, mas o diálogo e o toast são de antes dela.
- **Passo do celular escondido no tablet:** o `PhoneChargeStep` monta inteiro por baixo do `display: none` no tablet, com um segundo `useNow` de 1 s e um segundo `PaymentConfirmed`. Hoje é custo, não bug. Rever se a 04/05 puserem efeito com side effect nos passos.

# 02 — Quanto pagar: tudo, divisão igualitária e outro valor, com as validações

**Issue:** [#62](https://github.com/sgrande-delivery/delivery-indoor/issues/62)
**Feature:** [Pagamento da conta da mesa pelo app](../spec.md) — issue #24
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 01 ([#61](https://github.com/sgrande-delivery/delivery-indoor/issues/61))
**Status:** executada

## Objetivo

A primeira pergunta do pagamento: tudo que falta, dividir igualmente entre as pessoas da mesa e outro valor, cada opção com o valor que será cobrado. A regra de valor é um módulo puro, em centavos, com o saldo, a divisão, a leitura do valor digitado e a validação. É o único ponto do app que converte dinheiro. A interface entra no formulário da 01, nas três composições do design, e o resultado — `{ amount, split_mode }` — é o que a 03 manda na cobrança.

## Contexto

### Estado atual (depois da 01)

- `BoardPaymentForm` tem o lugar da seção de valor e o do resumo, e o `BoardPaymentFooter` tem o lugar de "Você paga agora" (01, mudanças 5 e 6).
- `remainingCents(options)` está em `src/services/board-payment-options.ts` (01, mudança 2), e é `max(0, amount_due − amount_paid)`.
- `BoardPaymentProvider` guarda a forma escolhida (01, mudança 9). Esta task acrescenta o valor.
- `PaymentOptionCard` (variantes `row` e `tile`) e `PaymentRadioGroup` vêm do client pela 01, e servem às opções desta task.
- **Primitivos:** `QuantityStepper` (`src/components/ui/QuantityStepper.tsx:23-32`: `value`, `onChange`, `min`, `max`, `size`, rótulos), `Input`, `Field` e `Radio`.
- **Dinheiro:** `formatCents` e `formatCentsPlain` de `src/helpers/money.ts` (#40). A #40 tirou o `toCents` do port, porque nenhuma tela do cardápio converte real em centavo. **Esta task não o traz de volta:** a conversão daqui é de texto digitado, e não de real.

### O que entra e o que sai

Entrada, de `payment-options` (centavos, delivery-api#1635):

```
amount_due: int    // o total da conta
amount_paid: int
pax: int | null    // o número de pessoas da movimentação; null quando o PDV não preencheu
```

Saída, a parte do corpo de `POST /boardMovements/{id}/charges` que é desta task (#1636):

```
amount: int                          // centavos, > 0 e ≤ o que falta pagar
split_mode: 'full' | 'equal' | 'custom'
```

O servidor recusa valor ≤ 0 (422) e acima do saldo (422 com `internal_code` próprio), e é ele quem decide. A validação daqui é a da RF-04, para o erro aparecer escrito antes de qualquer request.

### Requisitos cobertos

- **RF-02:** três opções, cada uma com o valor que será cobrado.
- **RF-03:** "dividir igualmente" usa o `pax` e mostra a divisão em texto; sem `pax`, o app pergunta quantas pessoas.
- **RF-04:** "outro valor" aceita valor maior que zero e no máximo o que falta, com o erro escrito.
- **RN-01:** o valor é derivado do saldo de agora, a cada render; a 03 relê o saldo antes de criar a cobrança.
- **RN-02:** nenhum texto promete conta fechada fora da opção que zera o saldo.
- **RN-11:** centavos dos dois lados; a conversão do valor digitado acontece num ponto só.
- **Decisão pendente 1 da spec:** o `pax` é usado quando existe; nulo, o app pergunta e **não** grava na movimentação.

### Referência de design

- **Celular — `Conta · celular · pagar pelo app`:** três linhas de opção com rádio à esquerda, título, apoio e valor à direita:
  - "Tudo que falta" · "Fecha a conta da mesa" · R$ 95,43;
  - "Dividir igualmente" · "R$ 95,43 ÷ 2 pessoas" · R$ 47,72;
  - "Outro valor" · "Ex.: só o que você consumiu" · R$ 50,00.

  No rodapé, "Você paga agora" com o valor em display 20.
- **Tablet em pé — `Pagamento · tablet em pé · valor e forma`:** três segmentos lado a lado (altura mínima 76, raio 16, borda 1.5 `line`; marcado com borda 2 em marca e o véu dela). O valor vai em cima (17/800 `ink`) e o rótulo embaixo (13/700 `muted`): "R$ 95,43 · Tudo", "R$ 47,72 · Dividir ÷ 2", "Outro valor · digitar". Abaixo das formas vem o resumo em `field` (raio 18): "Total da conta R$ 155,43", "Já pago − R$ 60,00", a linha e "Você vai pagar R$ 95,43" (800).
- **Tablet deitado — `Main`, coluna da direita:** um controle segmentado sobre trilha `field` (raio 14, respiro 4), com itens de 48 e o marcado em `card` com sombra: "Tudo · R$ 95,43", "Dividir · ÷ pessoas", "Outro valor · digitar". Não há resumo, porque o card de destaque logo acima já mostra o que falta e o que foi pago. O valor vai no CTA (03).
- **Design system:** `design-system/components/AmountOption/README.md`:
  - indicador de 20, título 13.5/700, apoio 11 `muted`, valor 14/800 à direita;
  - altura mínima 62, raio 16, borda 1.5 `line` e `elevation-sm`; marcada, borda `primary` e `elevation-md`;
  - o alvo de toque é a linha inteira;
  - "Outro valor" é campo com teclado numérico.

### Decisões

1. **Uma escolha guardada, um valor derivado.** O provider guarda a **escolha** (`{ mode: 'full' }`, `{ mode: 'equal'; people }` ou `{ mode: 'custom'; digits }`), e nunca o valor em centavos. O valor sai de `resolveAmount(choice, remaining)` a cada render. Por isso, quando o garçom lança um item e a #58 invalida `payment-options`, o "tudo que falta" muda sozinho, e o valor digitado em "outro valor" é revalidado contra o saldo novo (RN-01).
2. **A divisão arredonda para cima, e nunca passa do que falta.** `equalShareCents(remaining, people) = min(remaining, ceil(remaining / people))`. Com 9543 ÷ 2 = 4771,5, a parte é **4772**, os R$ 47,72 do canvas. Assim quem paga a última parte paga "tudo que falta", R$ 47,71, como a RN-02 descreve. O arredondamento para baixo deixaria um centavo órfão na conta.
3. **De onde vem o número de pessoas.**
   - Com `pax ≥ 2`, a divisão usa o `pax`, e o apoio diz "÷ {pax} pessoas". Não há stepper: é a RF-03 literal.
   - Com `pax` nulo ou menor que 2, ao marcar "dividir igualmente" aparece "Dividir entre" com o `QuantityStepper` (mínimo 2, máximo 20, começa em 2).
   - O número fica só na escolha e não vai a lugar nenhum: o corpo da cobrança leva o `amount` e o `split_mode: 'equal'`, e não as pessoas (decisão pendente 1 da spec).
   - **Limitação registrada, para o dev:** depois de um pagamento parcial, a divisão é sobre o que falta, e não sobre o total. Com `pax = 2` e metade já paga, a segunda pessoa vê "÷ 2" sobre a metade restante. O canvas faz assim (o R$ 95,43 dividido é o que falta, com R$ 60,00 já pagos). Deixar ajustar as pessoas mesmo com `pax` é decisão de produto, fora desta task.
4. **O valor digitado é campo de dígitos, que enche da direita para a esquerda.** "Outro valor" usa `inputMode="numeric"`, e cada dígito entra pelos centavos: 5 → R$ 0,05; 5000 → R$ 50,00. É o teclado numérico que o `AmountOption` pede, e é o que faz a conversão sair sem `float`:
   - `centsFromDigits(raw: string): Cents | null` tira tudo que não é dígito e lê o inteiro, com no máximo 9 dígitos. Vazio é `null`;
   - é **a fronteira de conversão** da RN-11, num arquivo só;
   - colar "50,00" dá R$ 50,00, e colar "50" dá R$ 0,50. Isso é registrado aqui como comportamento conhecido da máscara.

   O campo mostra `formatCentsPlain` com o prefixo "R$" fora do texto editável, e o `value` controlado são os dígitos.
5. **Quando o erro aparece.**
   - **Acima do saldo:** na hora, enquanto digita. É o erro que pode nascer sozinho, com a releitura do saldo.
   - **Vazio e zero:** quando a 03 tenta criar a cobrança (`resolveAmount` devolve `ok: false`, e a 03 marca a tentativa).
   - Digitar limpa o erro de vazio e de zero, como a #47 faz com o nome.
   - O erro fica abaixo do campo, ligado por `aria-describedby`, com `role="alert"` só quando aparece no envio.
6. **A escolha inicial é "tudo que falta"**, como no canvas. Ela volta ao inicial quando a movimentação muda e quando uma cobrança termina `paid` (a 03 chama `resetAmount()`).
7. **Três composições da mesma escolha**, pelo `placement` da 01:
   - **`page` (celular):** linhas de `PaymentOptionCard` `row` num `PaymentRadioGroup`;
   - **`sheet` (tablet em pé):** três `tile` lado a lado, com valor em cima e rótulo embaixo;
   - **`column` (tablet deitado):** controle segmentado sobre trilha `field`.

   O campo de valor e o stepper entram abaixo das opções nos três. Os três são `radiogroup` rotulados por "Quanto você vai pagar?", com o mesmo teclado da lista de formas.

### Copy

| Onde | Texto | Fonte |
|---|---|---|
| Seção | "Quanto você vai pagar?" | canvas, literal |
| Celular | "Tudo que falta" · "Fecha a conta da mesa"; "Dividir igualmente" · "{R$ que falta} ÷ {n} pessoas"; "Outro valor" · "Ex.: só o que você consumiu" | canvas, literal |
| Tablet em pé | "Tudo"; "Dividir ÷ {n}"; "Outro valor" · "digitar" | canvas, literal |
| Tablet deitado | "Tudo" · "{R$}"; "Dividir" · "÷ {n} pessoas" (sem `n`, "÷ pessoas"); "Outro valor" · "digitar" | canvas; o "÷ {n} pessoas" com número é **derivado** |
| Stepper | "Dividir entre" · "{n} pessoas"; rótulos "Menos uma pessoa" e "Mais uma pessoa" | **derivada** |
| Campo | rótulo "Valor que você vai pagar"; placeholder "R$ 0,00" | **derivada** |
| Erro, vazio | "Digite o valor que você vai pagar." | **derivada** |
| Erro, zero | "O valor precisa ser maior que zero." | **derivada** |
| Erro, acima | "O valor passa do que falta pagar ({R$ que falta})." | **derivada** |
| Resumo (tablet em pé) | "Total da conta" · "Já pago" · "Você vai pagar" | canvas, literal |
| Rodapé (celular) | "Você paga agora" | canvas, literal |

### Armadilhas

- **`amount_due` é o total.** A divisão e o "tudo que falta" são sobre `remainingCents`, e não sobre `amount_due`.
- **`Math.ceil` com `float`.** `ceil(remaining / people)` sobre inteiros é exato até 2^53; o perigo é só se algum dos dois deixar de ser inteiro. A guarda de inteiro da 01 garante a entrada, e `people` vem do stepper (inteiro).
- **Não formatar com `moneyFormat`.** Ele recebe reais. Todo valor desta task passa por `formatCents`/`formatCentsPlain`.
- **O campo controlado não pode guardar o texto formatado.** Guardar "R$ 50,00" e reler os dígitos dele a cada tecla faz o cursor pular e o backspace apagar a vírgula. O estado são os dígitos, e a formatação é só da exibição.
- **"Fecha a conta da mesa" só na opção que zera o saldo** (RN-02). O apoio de "outro valor", mesmo com o valor igual ao que falta, continua o do canvas.

## Mudanças

### 1. Módulo puro

`src/components/board-payment/amount/board-payment-amount.ts` (novo). Sem React e sem import em runtime: só `import type` de `@/types/board-payment`, para rodar no Node sem build (Testes).

```ts
export type SplitMode = 'full' | 'equal' | 'custom';

export type AmountChoice =
  | { mode: 'full' }
  | { mode: 'equal'; people: number }
  | { mode: 'custom'; digits: string };

export type AmountError = 'empty' | 'zero' | 'above_remaining';

export type ResolvedAmount =
  | { ok: true; amount: Cents; split_mode: SplitMode }
  | { ok: false; error: AmountError; split_mode: SplitMode };

export const MIN_SPLIT_PEOPLE = 2;
export const MAX_SPLIT_PEOPLE = 20;
export const MAX_AMOUNT_DIGITS = 9;

export function centsFromDigits(raw: string): Cents | null;                       // a fronteira (decisão 4)
export function equalShareCents(remaining: Cents, people: number): Cents;         // decisão 2
export function splitPeopleFor(pax: number | null): { people: number; fromServer: boolean }; // decisão 3
export function resolveAmount(choice: AmountChoice, remaining: Cents): ResolvedAmount;
```

`resolveAmount`:

- `full` → `remaining`;
- `equal` → `equalShareCents`;
- `custom` → `centsFromDigits`, e então: `null` dá `empty`, `0` dá `zero`, `> remaining` dá `above_remaining`.

### 2. Estado no provider

`src/providers/board-payment/BoardPaymentProvider.tsx` (alterado, criado pela 01): `+ amountChoice`, `+ setAmountChoice(choice)` e `+ resetAmount()`. A regra de zerar na troca de movimentação é a mesma da forma (01, decisão 9).

`src/components/board-payment/amount/use-resolved-amount.ts` (novo): `useResolvedAmount(options)`, que devolve `{ choice, resolved, remaining, people }` a partir do provider e da leitura da 01. É o que a 03 consome para o CTA e para o corpo da cobrança.

### 3. As opções

`src/components/board-payment/amount/` (novos):

- `AmountChoiceSection.tsx`: o rótulo e a composição pelo `placement` (decisão 7);
- `AmountOptionList.tsx` e `AmountOptionItem.tsx` (celular): `PaymentOptionCard` `row` com o indicador, o título, o apoio e o valor;
- `AmountSegments.tsx` e `AmountSegment.tsx` (tablet em pé): `PaymentOptionCard` `tile`, com o valor em cima;
- `AmountSegmentedControl.tsx` e `AmountSegmentedItem.tsx` (tablet deitado): a trilha `field` com os itens de 48;
- `amount-copy.ts`: a tabela de Copy;
- `amount-metrics.ts`: as medidas do canvas sem token (segmento de 76, trilha de 4, item de 48). Sem hex.

### 4. Pessoas e valor livre

- `SplitPeopleStepper.tsx` (novo): "Dividir entre", o `QuantityStepper` com `MIN_SPLIT_PEOPLE` e `MAX_SPLIT_PEOPLE` e "pessoas". Aparece só com `equal` marcado e `fromServer: false`.
- `CustomAmountField.tsx` (novo): o `Field`/`Input` com prefixo "R$", `inputMode="numeric"`, `autoComplete="off"`, `enterKeyHint="done"`, o valor exibido por `formatCentsPlain(centsFromDigits(digits) ?? 0)` e o erro da decisão 5. Aparece só com `custom` marcado, e ganha foco ao ser marcado.

### 5. Resumo e rodapé

- `PaymentAmountSummary.tsx` (novo, só no `sheet`): o bloco do canvas com "Total da conta" (`amount_due`), "Já pago" (`− amount_paid`), a linha e "Você vai pagar" (o valor resolvido). Com `ok: false`, "Você vai pagar" mostra "—".
- `BoardPaymentFooter.tsx` (alterado, criado pela 01): no `page`, "Você paga agora" com o valor resolvido (ou "—"), acima do lugar do CTA da 03.
- `BoardPaymentForm.tsx` (alterado, criado pela 01): monta a `AmountChoiceSection` no lugar da seção de valor e o resumo no lugar dele.

## Testes

Não há suíte automatizada.

**Estáticos:**

1. `npx next typegen` e `npx tsc --noEmit` sem erros.
2. `npx eslint src app scripts` sem erros novos.
3. `yarn build` com as vars de restaurante conclui.
4. `grep -rn "parseFloat\|toFixed\|\* 100\|/ 100\|moneyFormat" src/components/board-payment/amount` não encontra nada.

**A regra, no Node 24** (que roda TypeScript sem build). Abrir um `node` na raiz do repo e importar o módulo:

```js
const m = await import('./src/components/board-payment/amount/board-payment-amount.ts');
```

| Chamada | Esperado |
|---|---|
| `m.equalShareCents(9543, 2)` | `4772` |
| `m.equalShareCents(9543, 3)` | `3181` |
| `m.equalShareCents(1, 2)` | `1` |
| `m.equalShareCents(10000, 4)` | `2500` |
| `m.centsFromDigits('')` | `null` |
| `m.centsFromDigits('5000')` | `5000` |
| `m.centsFromDigits('R$ 50,00')` | `5000` |
| `m.centsFromDigits('0')` | `0` |
| `m.resolveAmount({ mode: 'full' }, 9543)` | `{ ok: true, amount: 9543, split_mode: 'full' }` |
| `m.resolveAmount({ mode: 'equal', people: 2 }, 9543)` | `{ ok: true, amount: 4772, split_mode: 'equal' }` |
| `m.resolveAmount({ mode: 'custom', digits: '' }, 9543)` | `{ ok: false, error: 'empty', … }` |
| `m.resolveAmount({ mode: 'custom', digits: '000' }, 9543)` | `{ ok: false, error: 'zero', … }` |
| `m.resolveAmount({ mode: 'custom', digits: '9544' }, 9543)` | `{ ok: false, error: 'above_remaining', … }` |
| `m.resolveAmount({ mode: 'custom', digits: '9543' }, 9543)` | `{ ok: true, amount: 9543, split_mode: 'custom' }` |
| `m.splitPeopleFor(2)` / `m.splitPeopleFor(null)` / `m.splitPeopleFor(1)` | `{ people: 2, fromServer: true }` / `{ people: 2, fromServer: false }` / `{ people: 2, fromServer: false }` |

**No navegador**, com a base da 01 e as fixtures dela no "Override content" do DevTools (A: a conta do canvas, com `pax: 2`).

1. **390 × 844, fixture A.** **Observar:** as três linhas com R$ 95,43, R$ 47,72 e o "Outro valor". "Tudo que falta" vem marcado, e "Você paga agora R$ 95,43" no rodapé.
2. **Outro valor.** Marcar, digitar 5, 0, 0, 0. **Observar:** "R$ 50,00", e o rodapé acompanha. Digitar até passar de 9543: o erro "O valor passa do que falta pagar (R$ 95,43)." aparece na hora. Apagar tudo: sem erro até a 03 tentar criar.
3. **Sem `pax`.** A fixture A com `pax: null`. Marcar "Dividir igualmente". **Observar:** "Dividir entre [− 2 +] pessoas", e com 3, "R$ 31,81", o apoio "R$ 95,43 ÷ 3 pessoas". Nenhuma requisição sai ao mexer no stepper.
4. **820 × 1180.** **Observar:** os três segmentos ("R$ 95,43 · Tudo", "R$ 47,72 · Dividir ÷ 2", "Outro valor · digitar") e o resumo "Total da conta R$ 155,43 · Já pago − R$ 60,00 · Você vai pagar R$ 95,43".
5. **1180 × 820, em `/board`.** **Observar:** o controle segmentado na coluna da direita, sem resumo.
6. **O saldo muda.** Com "Tudo que falta" marcado, trocar o override para `amount_due: 18543` e forçar a releitura (lançar um item no PDV, ou voltar o foco à aba). **Observar:** a opção passa a R$ 125,43, sem reload. Com "Outro valor" em R$ 100,00 e o override de volta a 15543: o erro de acima do saldo aparece.
7. **Teclado.** `Tab` entra uma vez no grupo, e as setas trocam a opção. Marcar "Outro valor" põe o foco no campo, e o teclado numérico abre no celular.
8. **Alvos.** Linhas, segmentos, itens do controle e botões do stepper têm ≥ 44 px.

## Critérios de aceitação

- [x] `equalShareCents`, `centsFromDigits` e `resolveAmount` devolvem a tabela de Testes, sem `float`, sem `* 100` e sem `/ 100` no módulo.
- [ ] O provider guarda a escolha, e não o valor: o "tudo que falta" acompanha uma releitura de `payment-options` sem reload.
- [ ] Com `pax ≥ 2`, a divisão usa o `pax` sem perguntar; com `pax` nulo ou menor que 2, o stepper pergunta, e o número não vai em requisição nenhuma.
- [ ] "Outro valor" recusa vazio, zero e acima do saldo com o erro escrito abaixo do campo; o de acima aparece ao digitar, e os outros dois na tentativa de criar.
- [ ] Só "Tudo que falta" diz "Fecha a conta da mesa".
- [ ] As três composições (linhas, segmentos e controle segmentado) aparecem nos seus formatos, com a copy do canvas.
- [ ] `useResolvedAmount` entrega `{ amount, split_mode }` pronto para o corpo da cobrança.
- [x] Nenhum arquivo de `src/theme/`, `src/components/ui/` ou `src/fonts/` alterado, e sem hex.
- [x] `npx tsc --noEmit`, o lint e o `yarn build` passam.

## Fora de escopo

- **Criar a cobrança**, o CTA, a releitura do saldo antes de criar e o erro de vazio e de zero marcado no envio: 03.
- **A recusa de valor acima do saldo pelo servidor** (422 da criação): 06.
- **Gravar o número de pessoas na movimentação:** decisão pendente 1 da spec (não grava).
- **Ajustar as pessoas com `pax` preenchido:** limitação registrada na decisão 3, para o dev.
- **Pagar por item** (o `coverage` do PDV): fora do escopo da spec.
- **Gorjeta escolhida pelo cliente:** fora do escopo da spec (RN-12).

## Implementação

**Concluída em:** 2026-12-02 (código, módulo provado em script descartável e checagens estáticas; falta o roteiro no navegador, que o orquestrador faz)

### Camadas tocadas

- **Módulo puro:** `src/components/board-payment/amount/board-payment-amount.ts` (`centsFromDigits`, `sanitizeAmountDigits`, `equalShareCents`, `splitPeopleFor`, `resolveAmount`; só `import type`).
- **Estado:** `src/providers/board-payment/BoardPaymentProvider.tsx` (`amountChoice`, `setAmountChoice`, `resetAmount`, `isAmountAttempted`, `markAmountAttempted`), `amount/use-resolved-amount.ts`.
- **Opções:** `amount/AmountChoiceSection`, `AmountOptionList` e `AmountOptionItem` (celular), `AmountSegments` e `AmountSegment` (tablet em pé), `AmountSegmentedControl` e `AmountSegmentedItem` (tablet deitado), `amount-copy.ts`, `amount-metrics.ts`.
- **Pessoas, valor livre e resumo:** `amount/SplitPeopleStepper`, `amount/CustomAmountField`, `amount/PaymentAmountSummary`.
- **Composição:** `BoardPaymentForm` (seção de valor antes das formas, resumo no `sheet`), `BoardPaymentFooter` ("Você paga agora" no celular), `BoardPaymentPage`, `board-payment-metrics.ts` (`formGap`).
- **Compartilhado:** `options/payment-radio.ts` ganhou `handleRadioGroupKeyDown` (saiu do `PaymentRadioGroup`, que agora o usa), para os três grupos de valor terem o mesmo teclado.

### Contratos consumidos

- `payment-options` (`amount_due`, `amount_paid`, `pax`), já tipado pela 01. Nenhum contrato novo, nenhuma requisição nova. Mexer no stepper de pessoas não dispara rede.
- O que sai para a 03: `useResolvedAmount(options).resolved`, que é `{ ok: true, amount, split_mode }` ou `{ ok: false, error, split_mode }`.

### Variáveis de ambiente novas

- Nenhuma.

### A regra, provada em script descartável (Node 24, apagado)

Saldo de referência 9543 (R$ 95,43). Tudo conferido: OK.

| Chamada | Resultado |
|---|---|
| `equalShareCents(9543, 2)` / `(9543, 3)` / `(9543, 7)` / `(9543, 1)` | 4772 / 3181 / 1364 / 9543 |
| `equalShareCents(1, 2)` / `(10000, 4)` | 1 / 2500 |
| `equalShareCents(0, 2)` / `(-5, 2)` | 0 / 0 |
| partes em sequência, 9543 ÷ 2 | 4772 + 4771, sobra 0 |
| partes em sequência, 9543 ÷ 7 | 1364 + 1364 + 1363 × 5, sobra 0 |
| partes em sequência, 10000 ÷ 3 | 3334 + 3333 + 3333, sobra 0 |
| `centsFromDigits('')` / `'0'` / `'5'` / `'50'` / `'5000'` | null / 0 / 5 / 50 / 5000 |
| `centsFromDigits('R$ 50,00')` / `'-50'` / `'00050'` | 5000 / 50 / 50 |
| `centsFromDigits('1234567890123')` | 123456789 (corta em 9 dígitos) |
| `resolveAmount` full 9543 / full 0 | ok 9543 / `zero` |
| `resolveAmount` equal 2, 3 e 7 | ok 4772, 3181 e 1364 |
| `resolveAmount` custom `''` / `'000'` / `'9544'` | `empty` / `zero` / `above_remaining` |
| `resolveAmount` custom `'9543'` / `'9542'` | ok 9543 / ok 9542 |
| `resolveAmount` custom `'5000'` com saldo 4000 | `above_remaining` |
| `splitPeopleFor(2)` / `(3)` / `(7)` | `{ people: n, fromServer: true }` |
| `splitPeopleFor(1)` / `(null)` / `(0)` | `{ people: 2, fromServer: false }` |

A divisão sobra: 9543 ÷ 2 dá 4772 para quem paga primeiro e 4771 para o último, que é o que a `full` pagaria sobre o saldo que sobrou.

### Decisões que tomei por conta própria

1. **`PaymentOptionCard` não serviu às linhas e aos segmentos.** Ele desenha caixa de ícone à esquerda e rádio à direita; a linha de valor pede o indicador à esquerda e o valor à direita, e o segmento é texto centrado. Criei `AmountOptionItem`, `AmountSegment` e `AmountSegmentedItem` com a métrica de `paymentOptionMetrics` onde ela vale (linha: 62, raio 16, bordas 1.5 e 2, `elevations.sm`/`md`). O `PaymentRadioGroup` serve à linha; os outros dois grupos usam o mesmo teclado via `handleRadioGroupKeyDown`.
2. **Tentativa de pagar vive no provider** (`isAmountAttempted`, `markAmountAttempted()`), limpa por `setAmountChoice` e `resetAmount`. A task diz que a 03 "marca a tentativa" e que digitar limpa o erro, o que precisa de estado em algum lugar; a 03 só chama `markAmountAttempted()` quando `resolved.ok === false`.
3. **`pax >= 2` ignora o `people` guardado na escolha.** `useResolvedAmount` usa o número do servidor sempre, para um `pax` que mude na releitura valer sem reset.
4. **Sem `pax`, o número de pessoas padrão é 2** nas três composições, e o que a escolha guarda passa a valer ao marcar "dividir igualmente". No tablet deitado, enquanto o número é desconhecido (sem `pax` e sem a opção marcada), o apoio é "÷ pessoas", como a Copy pede; marcada, vira "÷ n pessoas".
5. **`sanitizeAmountDigits` no módulo:** tira os zeros à esquerda (`'000'` vira `'0'`) e corta em 9 dígitos. O campo guarda isso. Apagar até o zero esvazia o campo (senão "0,00" nunca deixaria de ser valor), e digitar `0` num campo vazio vira "0,00", que é como o erro de zero é alcançável.
6. **O valor da linha "Outro valor" é "—"** quando não está marcada ou não vale; o canvas desenha R$ 50,00, que é exemplo.
7. **Placeholder "0,00", não "R$ 0,00",** porque o `R$` já é o prefixo fora do texto editável; escrever os dois repetiria o símbolo.
8. **O campo usa `FieldShell` e `FieldControl` de `@/components/ui/Field`** (publicados lá), e não o `Input`, porque o `Input` não aceita o prefixo `R$` (omite `startAdornment`). Sem edição no DS.
9. **Rodapé só no celular.** O "Você paga agora" é do `page`; o resumo é do corpo do `sheet`, e a coluna não tem resumo nem rodapé de valor (o CTA da 03 leva o valor). Então a condição `isOffline &&` caiu **só na página**, que agora monta o rodapé com `isOffline || state === 'form'`. Na folha e na coluna ela fica, porque o rodapé de lá só tem a frase de offline até a 03 pôr o CTA. O `BoardPaymentFooter` lê `useIsOffline()` ele mesmo.
10. **O aviso de releitura falhou continua acima do valor,** no `BoardPaymentContent`, antes de tudo, e vale para os três (não mudei).
11. **Espaço entre seções:** `formGap` por formato (celular 19, folha 22, coluna 16) = gap do contêiner + a margem do rótulo da seção nos artboards (9 + 10 e 10 + 6). Sai da leitura do canvas, não de medida no navegador.
12. **O foco no campo é um pedido contado, da seção** (`focusRequest` e o `inputRef`, com o efeito na `AmountChoiceSection`, que não remonta com o campo). Tocar, Enter ou Espaço em "Outro valor" pede o foco, com a opção marcada ou não (as setas já a marcam antes, então só assim Enter e Espaço chegam ao campo); as setas, Home e End nunca pedem, e `isNavigatingRef` (ligado nas teclas de navegação, zerado por qualquer outra tecla e por qualquer ponteiro) é o que as distingue. Montar ou remontar o campo nunca foca: o giro do tablet remonta a seção com 0 e o campo nasce sem foco, para não abrir o teclado sozinho.
13. **Voltar a "outro valor" perde os dígitos** (a escolha é substituída ao trocar de modo). Simples e previsível; guardar o último valor digitado é follow-up barato.
14. **`AmountChoice` e `SplitMode` moram em `src/types/board-payment.ts`** (o módulo puro os reexporta), e o provider não importa de `components/`.
15. **Stepper em `xs` com `touchTargetArea`**, como o do carrinho: o alvo de 44 vem da área invisível de cada botão.
16. **Anúncio do erro:** o erro fica escrito abaixo do campo, com o ícone de erro, e é anunciado por uma região viva `role="alert"` que só recebe texto depois de uma tentativa de pagar (inclusive `above_remaining`). O texto que já estava na tela quando o campo montou não é anunciado: o campo guarda o anúncio da montagem e só preenche a região quando ele muda, então girar o tablet não repete o erro. A primeira tentativa, ou uma tentativa depois de qualquer mudança, anuncia; repetir a mesma tentativa sem mudar nada não anuncia (o erro segue escrito e ligado por `aria-describedby`). Fica para a 03 escolher entre levar o foco ao campo quando a tentativa for bloqueada (como a #43 faz com o grupo pendente) ou o provider passar a contar tentativas.
17. **"Já pago" some do resumo quando nada foi pago** (o canvas só desenha o caso com pagamento; "− R$ 0,00" seria ruído).

### Diferenças entre o texto da task e o código

- **`PaymentOptionCard` `row`/`tile`** não é usado nas opções de valor (decisão 1).
- **Provider** ganhou `isAmountAttempted` e `markAmountAttempted`, além dos três itens da task (decisão 2).
- O `equalShareCents` com `remaining <= 0` devolve 0 e com `people` inválido divide por 1; `resolveAmount` com `full`/`equal` e valor 0 devolve `zero`. A task não detalhava essas bordas.

### Verificação estática

- `npx next typegen && npx tsc --noEmit`: sem erros.
- `npx eslint src app scripts`: sem erros (dois arquivos corrigidos com `--fix` do prettier).
- `next build` com as vars de restaurante, **numa cópia em `/tmp`** (o dev server da 3468 usa o `.next` do checkout): conclui, `/board/payment` na lista (1.41 kB).
- `grep parseFloat|toFixed|* 100|/ 100|moneyFormat` em `amount/`: nada. Hex em `board-payment/`: nada. `git status`: nada em `src/theme/`, `src/components/ui/`, `src/fonts/`.

### Como testar

1. Com o dev server na 3468 e uma movimentação aberta, abrir `/board/payment?session=<uuid>` com a fixture A (`pax: 2`) no `payment-options`, e seguir os 8 passos de "Testes", nos três formatos: 390 × 844 (linhas), 820 × 1180 (segmentos e resumo) e 1180 × 820 em `/board` (trilha, sem resumo).
2. Fixture A com `pax: null` para o stepper, e uma mudança de `amount_due` para 18543 (e depois de volta a 15543 com R$ 100,00 digitado) para o saldo.

### Validação no navegador

2026-12-02, dev server na 3468 contra a API local, com a mesa 005 aberta. A resposta de `payment-options` veio servida pelo Playwright, como o "Override content" do DevTools, sem mock no código. A fixture A tem `amount_due` 15543, `amount_paid` 6000 e `pax: 2`. Nos vídeos, a fixture é 7200 / 0 com `pax: null`, igual à conta real da mesa, para o valor bater com o card de destaque.

Os 8 passos de "Testes":

1. **Celular, 390 × 844:** as três linhas, R$ 95,43 e R$ 47,72, com "Tudo que falta" marcado e "Você paga agora" no rodapé. ✓
2. **Outro valor, nos três formatos:**
   - digitar 5, 0, 0, 0 dá R$ 50,00;
   - um dígito a mais mostra "O valor passa do que falta pagar", na hora;
   - o Backspace volta a R$ 50,00. ✓
3. **Sem `pax`:**
   - aparece "Dividir entre − 2 + pessoas";
   - o "+" dá "÷ 3 pessoas" e R$ 31,81 na fixture A, ou R$ 24,00 na do vídeo, sem requisição nova. ✓
4. **Folha, 820 × 1180:** os três segmentos e o resumo. "Já pago" some com `amount_paid` 0. ✓
5. **Coluna, 1180 × 820, em `/board`:** o controle segmentado, sem resumo. ✓
6. **Saldo que muda:**
   - com "Tudo" marcado, a releitura leva a opção a R$ 185,43 sem reload, com uma requisição;
   - na coluna, a releitura foi pelo "Atualizar a conta", e no celular e na folha, pela volta da conexão. ✓
7. **Teclado, no celular e na folha:**
   - as setas dão a volta nas três opções nos dois sentidos, e Home e End também funcionam, com o foco sempre no rádio;
   - toque, Enter ou Espaço em "Outro valor" focam o campo, marcado ou não, inclusive depois de setas;
   - as setas não focam o campo, nem depois de um toque anterior (toque em "Outro valor", depois "Tudo", depois setas: o caso do review);
   - Enter e Espaço em "Tudo" não fazem nada;
   - girar de deitado para em pé com R$ 30,00 digitado remonta o campo na folha sem foco e mantém o valor. ✓
8. **Alvos:**
   - linhas de 62 px, segmentos de 76 px e itens da trilha de 48 px;
   - o stepper é desenhado em 26 × 26, com área de 44 × 44 pelo `::after`;
   - tocar a 20 px do centro responde. ✓

**Espaçamento:** o respiro entre a seção de valor e "Forma de pagamento", medido no navegador, é de 19 no celular, 22 na folha e 16 na coluna, igual ao `formGap`.

**Evidência:**
- vídeos `62-pagamento-valor-celular.mp4`, `62-pagamento-valor-tablet-pe.mp4`, `62-pagamento-valor-tablet-deitado.mp4` e o combinado `62-pagamento-valor-celular-e-tablet.mp4`;
- prints `62-<formato>-A`, `-dividir-sem-pax`, `-outro-50`, `-outro-acima` e `62-giro-outro-valor-sem-foco`.

### O que NÃO foi verificado

- **Leitor de tela real.** O anúncio da região viva foi conferido pelo código e pela semântica do ARIA, não com VoiceOver nem TalkBack.
- **Teclado numérico de celular de verdade.** O Playwright não abre teclado; o `inputMode="numeric"` foi conferido no DOM.
- **Colar no campo e mover o cursor no meio dos dígitos.**
- **Tempo real por socket.** A releitura foi forçada pelo botão e pela volta da conexão. A chave de `payment-options` está no grupo `movement` da 01.
- **O erro de vazio e de zero.** Ainda não existe CTA (03), então esse erro só aparece quando a 03 chamar `markAmountAttempted()`.

## Follow-ups identificados em review

- Guardar o último valor digitado e o número de pessoas ao trocar de opção (decisão 13).
- "÷ N" sobre o que falta depois de um pagamento parcial é decisão de produto: com `pax` 2 e R$ 47,72 já pagos, a parte igual é R$ 23,86.
- Um helper compartilhado para a borda de seleção e o anel de foco, hoje repetidos nas opções de forma e de valor.
- Teste automatizado do módulo puro quando houver suíte.

## Branch

`task/62-board-payment-amount-choice`, cortada de `task/61-board-payment-options-screen` (38f32c8) em 2026-12-02, no checkout principal.

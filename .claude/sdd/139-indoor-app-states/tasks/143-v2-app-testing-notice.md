# 04 — Faixa, selo e aviso de primeiro acesso do app em testes, na redesign

**Issue:** [#143](https://github.com/sgrande-delivery/delivery-indoor/issues/143)
**Feature:** [Estado do app de mesa: fora do ar e em testes](../spec.md) — issue #139
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 03 (#141, shipped, PR contra a `feat/indoor-v2`)
**Status:** shipped

## Objetivo

Na redesign, o app de mesa marcado como em testes no painel (`environment: 'test'`) passa a avisar o cliente, com três peças:
- uma faixa persistente no topo de toda rota;
- o selo `Teste` ao lado do nome do app;
- um aviso de primeiro acesso, que abre uma vez por mesa aberta.

A copy diz a verdade da mesa: o pedido vai para a cozinha e o pagamento pelo app é cobrado. Em produção, nada disso existe no DOM.

## Contexto

**Cobre** RF-03, RF-04, RF-05 e RF-06 e as RN-02, RN-05, RN-08, RN-09 e RN-10 da [spec](../spec.md), na stack v2. A decisão pendente 1 vale com o default: o "já li" é por movimentação.

### Estado atual no código (`task/141-v2-app-offline-screen`, sobre `origin/feat/indoor-v2` `1c6c720`)

- `src/branding/branding.ts`: o `Branding` já tem `testing: boolean` (`app?.environment === 'test'`), entregue pela 03. O `useBranding()` (`src/hooks/use-branding.ts`) devolve `null` até `/restaurants` e `/apps` resolverem.
- `src/components/shell/AppShell.tsx`:
  - a moldura é `Root` (`:33`), com `TopBarSlot` (`:40`, a `TableTopBar`, visível só no tablet), `OfflineBanner` (`:196`) e `Frame` (`:197`) com o `Scroller` (`:199`);
  - o `AppShell` está dentro do `BoardSessionProvider` (`src/App.tsx`), então lê `useBoardSession()`;
  - o documento nunca rola, e a faixa entra fora do `Scroller`.
- `src/components/menu/HomeHeader.tsx:71-75`: o `NameRow` é flex com `gap` e foi deixado assim para o selo do client (comentário em `:70`). O nome é o `<h1>` `Name` (`:77`, montado em `:110-112`).
- `src/components/shell/TableTopBar.tsx`: o nome da marca é `{brand.name && <Name>{brand.name}</Name>}` (`:141`), dentro do bloco da marca com `gap: metrics.brandGap` (`:51`). O `AppShell` monta o `brand` a partir do `useBranding()`.
- `src/providers/board-session/board-session-state.ts:7-11`: todo estado da sessão tem `sessionId: string | null`.
- `src/theme/component-tokens.ts`: o `appTestingMetrics` (banner, badge e sheet, com o `desktop`) já está vendorado, com a parte `sheet.link`, que não será usada. **Nenhum token muda.**
- `src/components/ui/`:
  - o `Overlay` (sheet abaixo de 1024, diálogo acima) exige `aria-label` ou `header`;
  - o `Button` tem a variante `inverse` (`Button.tsx:30,36`);
  - `science`, `receipt_long`, `credit_card` e `room_service` estão no subset de `icon-names.ts`.
- `app/sandbox/estados/_components/StatesSandbox.tsx`: tem a seção `App fora do ar`, da 03.

### A fonte do port

O `delivery-client` `origin/master` `226c7e9f`, em `src/components/app-testing/`:
- `AppTestingNotice.tsx`
- `AppTestingBanner.tsx`
- `AppTestingBadge.tsx`
- `AppTestingSheet.tsx`
- `app-testing-acknowledgement.ts`

Use `git -C /home/ricardo/workspace/sgrande-delivery/delivery-client show origin/master:src/components/app-testing/<arquivo>`. A anatomia e as medidas estão na task 181 de lá, na seção "A anatomia, transcrita da fonte".

### Referência de design

As células `Início · em testes` e `Início desktop · em testes`, mais a seção de componentes (faixa, selo e sheet), da página `Brasa Punch - Estados do App` do [canvas do client](https://claude.ai/code/artifact/00f39abb-79e7-4225-ab1a-18a339df7e41). O layout, a hierarquia e as medidas valem, pelo `appTestingMetrics`. Muda o que a spec diz:
- não há link de WhatsApp;
- a copy é a da seção "Copy" da spec, não a do canvas (RN-05);
- o aviso tem três itens na v2.

No tablet em pé (820), o aviso é sheet; no deitado (1180), é diálogo, pelo degrau do `Overlay`. A faixa de uma linha do desktop fica fora (spec, "Fora do escopo"): a faixa do celular vale em toda largura.

### Armadilhas

- **`theme.vars.palette`**, nunca `theme.palette`. A faixa, o selo e a caixa do ícone usam `secondary.main` e `secondary.contrastText` da marca em runtime (RN-09). Nenhum hex.
- **Não editar `src/theme/` nem `src/components/ui/`** (RN-08). As peças ficam em `src/components/app-testing/`.
- **Só `testing === true` liga** (RN-02). Com `useBranding()` `null` (marca resolvendo), nada de teste monta, e nem a faixa pisca.
- **`localStorage` lança no Safari privado e não existe no servidor.** Use o molde do client: `useSyncExternalStore`, `try/catch` em todo acesso, memória de sessão quando o storage falha, e `getServerSnapshot` dizendo "já reconhecido".
- **A chave do "já li" é por movimentação** (decisão pendente 1): `app_testing_acknowledged:<sessionId>`. Sem `sessionId`, ela é `app_testing_acknowledged`, uma por aparelho. O store do client é por chave única. Aqui a assinatura do hook passa a receber a chave, e a memória de sessão também é por chave, para que dispensar na mesa A não dispense na mesa B na mesma aba.
- **`Saiba mais` é texto de 12 px.** Ele precisa de alvo de toque de 44 px sem mudar o desenho (RN-10). Pode ser um `::before` absoluto ou `padding` com margem negativa. Meça no navegador.
- **`text-wrap: balance`** no título do aviso (aprendizado da 03 no `plan.md`).
- **A faixa não pode empurrar a moldura para fora da tela.** O `Root` do `AppShell` tem `blockSize: 100dvh`, e a faixa é um item a mais da coluna flex, com `flexShrink: 0`. Confira que o `Frame` encolhe e que a navegação inferior e a barra da sacola continuam visíveis.
- **O selo na `TableTopBar` disputa espaço** com as abas e o chip da mesa no tablet em pé (820). Meça se nada quebra nem corta.

## Mudanças

### 1. A flag de reconhecimento, por chave

`src/components/app-testing/app-testing-acknowledgement.ts` (novo), portado do client com a chave como parâmetro:

```ts
export function appTestingAcknowledgementKey(sessionId: string | null): string;
export function useAppTestingAcknowledged(key: string): [boolean, () => void];
```

- `getServerSnapshot` devolve `true`.
- O evento `storage` filtra pela chave.
- A memória de sessão é um `Set` de chaves reconhecidas.

### 2. A faixa

`src/components/app-testing/AppTestingBanner.tsx` (novo), portado do client, com a copy da spec:

```ts
const TITLE = 'App em fase de testes';
const SUBTITLE = 'Pedidos vão para a cozinha normalmente';
const LEARN_MORE = 'Saiba mais';
const LEARN_MORE_LABEL = 'Saiba mais sobre a fase de testes';
```

Sem `role="status"`, porque a faixa é permanente. O alvo do `Saiba mais` fica em 44 px.

### 3. O selo

`src/components/app-testing/AppTestingBadge.tsx` (novo), portado do client:
- lê `useBranding()?.testing`;
- devolve `null` fora de teste;
- tem ícone `science` `fill` e o texto `Teste`.

### 4. O aviso de primeiro acesso

`src/components/app-testing/AppTestingSheet.tsx` (novo), portado do client:
- sem o `WhatsAppLink`, o `Glyph` e a prop `whatsappHref`;
- `Overlay` com `aria-label={TITLE}`;
- CTA `Button variant="inverse" size="lg" fullWidth`;
- `text-wrap: balance` no título.

A copy:

```ts
const TITLE = 'Este app está em fase de testes';
const BODY = 'O restaurante ainda está ajustando o app. Enquanto isso:';
const CTA_LABEL = 'Entendi';
const ITEMS: NoticeItem[] = [
  { icon: 'receipt_long', title: 'Seu pedido vale', support: 'Ele vai para a cozinha e entra na conta da mesa' },
  { icon: 'credit_card', title: 'Pagamento pelo app é cobrado', support: 'O que você pagar por aqui é cobrado de verdade' },
  { icon: 'room_service', title: 'Na dúvida, chame o garçom', support: 'Ele confirma o pedido e a conta' },
];
```

### 5. Faixa e aviso juntos, no shell

`src/components/app-testing/AppTestingNotice.tsx` (novo): faixa, aviso e flag, como no client, porque o estado `open` é um só.

```tsx
const branding = useBranding();
const { sessionId } = useBoardSession();
const [acknowledged, acknowledge] = useAppTestingAcknowledged(appTestingAcknowledgementKey(sessionId));
const [reopened, setReopened] = useState(false);

if (!branding?.testing) {
  return null;
}

const open = reopened || !acknowledged;
```

- Não há splash na v2: `branding` não nulo já é o sinal de app carregado.
- Fechar por qualquer caminho grava a flag. `Saiba mais` só reabre.

`src/components/shell/AppShell.tsx` (alterado): `<AppTestingNotice />` entre o `TopBarSlot` e o `OfflineBanner`. Fica fora da região que rola, abaixo da `TableTopBar` no tablet e no topo no celular.

### 6. O selo ao lado do nome

- `src/components/menu/HomeHeader.tsx` (alterado): `<AppTestingBadge />` dentro do `NameRow`, depois do `Name`.
- `src/components/shell/TableTopBar.tsx` (alterado): `<AppTestingBadge />` ao lado do `Name` (`:141`), só quando há nome.

### 7. O specimen no sandbox

`app/sandbox/estados/_components/StatesSandbox.tsx` (alterado): uma seção `App em testes` com três peças:
- a faixa, com `onLearnMore` abrindo o aviso;
- o selo, sob um `BrandingProvider` forçado ou como peça pura. Se o `AppTestingBadge` só lê o hook, extraia uma peça pura (`AppTestingBadgeView`) e use-a no specimen;
- um botão que abre o aviso.

## Testes

Este repo não tem suíte automatizada. A verificação é manual e reprodutível.

**Estático:**

1. `npx next typegen` e depois `npx tsc --noEmit`.
2. `npx eslint src app scripts` sem erro novo.
3. `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build`.
4. `git diff origin/feat/indoor-v2 --stat -- src/theme src/components/ui` sai vazio.
5. `grep -rniE "whatsapp|não são entregues|nenhuma cobrança|simulad" src/components/app-testing` sai vazio.

**No navegador.** O ambiente é o mesmo da 03 (`plan.md`, "Aprendizados"):
- API local na 8095, restaurante 1, mesa aberta `88d619b7-d94f-445c-9d3d-cd6dbc30fa1f`;
- stub de socket na 3463;
- `NEXT_PUBLIC_APP_ID` qualquer, e `/apps/**` por `page.route` com o JSON completo do `App`.

| Cenário | Esperado |
|---|---|
| `environment: 'test'`, `/?session=<A>`, primeira vez | A faixa no topo e o aviso aberto sozinho depois que a marca resolve. O selo ao lado do nome no `HomeHeader` (celular) e na `TableTopBar` (tablet) |
| Fechar pelo CTA, pelo backdrop e pelo `Esc` (três cargas, `localStorage` limpo entre elas) | Fecha e grava `app_testing_acknowledged:<A>` |
| Recarregar `/?session=<A>` | A faixa e o selo continuam, e o aviso **não** abre |
| `/?session=<B>` (outra mesa aberta ou uuid de teste) no mesmo navegador | O aviso abre de novo |
| Sem `session` ("navegar sem mesa") | O aviso abre uma vez por aparelho (`app_testing_acknowledged`) |
| `Saiba mais` | Reabre o aviso. Fechar não muda a flag |
| A faixa em `/menu`, `/search`, `/cart`, `/board` e `/board/payment` | A faixa presente, e o conteúdo, a navegação inferior e a barra da sacola visíveis, sem corte |
| `environment: 'production'`, campo ausente, `/apps` 404 e sem `NEXT_PUBLIC_APP_ID` | `document.body.textContent.toLowerCase()` não contém `fase de testes` nem `teste` no selo. Nenhum `[aria-label="Este app está em fase de testes"]` |
| `localStorage` lançando (`page.addInitScript` que sobrescreve `Storage.prototype.setItem` para lançar) | O aviso fecha e não reabre até o reload |
| Modo escuro | Faixa, selo e aviso legíveis |
| `online: false` com `environment: 'test'` | Só a tela de fora do ar (a 03 vem antes). Nada de faixa |

Formatos: 390 × 844, 820 × 1180 e 1180 × 820.
- Meça o alvo do `Saiba mais` (≥ 44 px) e o do CTA.
- Meça o respiro da faixa (`padding 10/16/18`, gap 11) e o do aviso, pelo `appTestingMetrics`.
- Confira que o selo não quebra a `TableTopBar` em 820 e que o título do aviso não deixa palavra sozinha.

**Evidência:** MP4 do fluxo, no celular e no tablet deitado: primeira carga, aviso, `Entendi`, reload sem aviso, `Saiba mais`. Prints da faixa e do selo nos três formatos e do escuro. Tudo em `~/workspace/sgrande-delivery/.qa-evidence/139-indoor-app-states/143/`.

## Critérios de aceitação

- [x] Com `environment: 'test'`, a faixa aparece em toda rota, e o selo aparece no `HomeHeader` (celular) e na `TableTopBar` (tablet).
- [x] O aviso abre sozinho uma vez por movimentação, e uma vez por aparelho sem `session`. CTA, backdrop e `Esc` gravam a flag, e `Saiba mais` reabre o aviso.
- [x] A copy bate literalmente com a seção "Copy" da spec, com três itens, sem link e sem WhatsApp.
- [x] Em produção, com campo ausente, sem app e com 404, nada de teste existe no DOM.
- [x] Com `localStorage` lançando, o aviso fecha e não volta até o reload.
- [x] O `Saiba mais` e o CTA têm alvo de 44 px ou mais, medido.
- [x] A faixa não corta a navegação inferior, a barra da sacola nem o conteúdo, nos três formatos.
- [x] Nada mudou em `src/theme/` nem em `src/components/ui/`, e o `grep` 5 sai vazio.
- [x] `tsc`, `eslint` e `next build` passam.
- [x] MP4 e prints na pasta de evidência, com o respiro medido.

## Fora de escopo

- A faixa de uma linha do desktop (spec, "Fora do escopo").
- A `master`: task 02, que espera o PR #119.
- O toast "Conexão restabelecida" sobre a tela de fora do ar (follow-up da 03).
- Qualquer mudança em API, painel ou Vercel.

## Branch

`task/143-v2-app-testing-notice`, cortada de `task/141-v2-app-offline-screen` (`4cfbee5`, o PR #144) em 2026-12-10, no checkout principal. A 03 ainda não mergeou na `feat/indoor-v2`, e a 04 precisa do `testing` no `Branding` e da raiz do app dela. O PR vai contra a `task/141-v2-app-offline-screen` e é retargetado para a `feat/indoor-v2` depois do merge da 03.

## Implementação

**Concluída em:** 2026-12-10

### Arquivos tocados

- Novos em `src/components/app-testing/`: `app-testing-acknowledgement.ts`, `AppTestingBanner.tsx`, `AppTestingBadgeView.tsx`, `AppTestingBadge.tsx`, `AppTestingSheet.tsx`, `AppTestingNotice.tsx`.
- Alterados: `src/components/shell/AppShell.tsx`, `src/components/shell/TableTopBar.tsx`, `src/components/menu/HomeHeader.tsx`, `app/sandbox/estados/_components/StatesSandbox.tsx`.

### Decisões tomadas por conta própria

- `AppTestingBadgeView` (peça pura) extraída para o specimen; `AppTestingBadge` só lê o hook e delega a ela.
- `AppTestingNotice` não abre o aviso enquanto a sessão está em `loading` sem `sessionId` (instante antes da leitura da entrada da aba): a chave cairia na do aparelho e o aviso piscaria para uma mesa que já o dispensou.
- Alvo do `Saiba mais`: `::before` absoluto de 44 px de altura, centrado, com 8 px de folga lateral. Não medido no navegador ainda.
- `textWrap: 'balance'` no título do aviso.
- Removido o comentário de `HomeHeader` ("sem o selo do client") e a frase do JSDoc que dizia que não havia selo, agora falsos.
- Sem comentários de JSDoc portados do client; só os de WHY não óbvio.

### Resultado dos comandos

- `npx next typegen` + `npx tsc --noEmit`: ok.
- `npx eslint src app scripts`: sem erro nem warning novo.
- `next build` com as vars de restaurante: ok.
- `git diff origin/feat/indoor-v2 --stat -- src/theme src/components/ui`: vazio. `grep` 5: vazio.
- `prettier --check` nos arquivos tocados: ok.

### Validação no navegador

Ambiente: API local 8095 (restaurante 1, mesas A `88d619b7…` e B `52cca7c7…`), stub de socket 3463, `/apps/**` por `page.route`, Chromium do sistema, contexto novo (`localStorage` limpo) por cenário. Scripts em `~/workspace/sgrande-delivery/.qa-evidence/139-indoor-app-states/scripts/143-*.mjs`; evidência em `~/workspace/sgrande-delivery/.qa-evidence/139-indoor-app-states/143/`.

| Cenário | Resultado | Evidência |
|---|---|---|
| `test`, mesa A, primeira vez | faixa; aviso abre sozinho depois que a marca resolve, sem piscar (a sequência do `[aria-label]` no DOM foi `[false, true]`); selo no `HomeHeader` (390) e na `TableTopBar` (820, 1180) | `rota_menu-390/820/1180.png`, `aviso-*.png`, `143-func.mjs` |
| Fechar por CTA, backdrop e `Esc` | os três fecham e gravam `app_testing_acknowledged:<A>` | `143-func.mjs` |
| Reload da mesa A | faixa e selo ficam, aviso não abre | `fluxo-celular.mp4`, `fluxo-tablet-deitado.mp4` |
| Mesa B no mesmo navegador | aviso abre; só grava B ao fechar, e a flag de A permanece | `143-func.mjs` |
| Sem `session` | aviso abre uma vez (`app_testing_acknowledged`); reload não reabre | `143-func.mjs` |
| `Saiba mais` | reabre o aviso; fechar não muda a flag | MP4s, `143-func.mjs` |
| Faixa em `/`, `/menu`, `/search`, `/cart`, `/board`, `/board/payment`, 390 / 820 / 1180 | faixa presente (`top` 0 no celular, 72 abaixo da `TableTopBar`; altura 52), `scrollHeight == innerHeight`, navegação inferior com `bottom == 844`, `main` até a borda | `rota_*-{390,820,1180}.png`, `143-routes.mjs` |
| Barra da sacola com item (celular 390, tablet em pé 820, deitado 1180) | "Ver sacola" 707-761 acima da nav (771-844); dock do 820 termina em 1180; "Enviar pedido" do 1180 termina em 800 de 820. **Com `/cart` mockado, ver "O que NÃO foi verificado"** | `sacola-{390,820,1180}.png`, `143-cart.mjs` |
| Produção: `production`, campo ausente, `environment: 'staging'`, `/apps` 404, sem `NEXT_PUBLIC_APP_ID` | `textContent` sem `fase de testes`, nenhum `[aria-label]` do aviso, nenhum selo; sem a variável, 0 requisições a `/apps/` | `143-func.mjs`, `143-novar.mjs` |
| `Storage.prototype.setItem` lançando | aviso fecha, não reabre até o reload; depois do reload reabre | `143-func.mjs` |
| Modo escuro | faixa, selo, caixa do ícone e aviso legíveis (a secundária da marca é a mesma nos dois esquemas) | `aviso-celular-escuro.png`, `faixa-*-escuro.png` |
| `online: false` + `environment: 'test'` | só a tela de fora do ar; sem faixa, sem `saiba mais`, sem aviso | `143-func.mjs` |
| `/?session=A&product=<id>` em app de teste | dois modais, ver abaixo | `modais-{390,1180}.png`, `143-modals.mjs` |
| `/sandbox/estados?session=A`, seção "App em testes" | faixa, selo e botão do aviso renderizam; o aviso abre e fecha; console sem warning nem erro (fora o do LCP/token que já existem) | `sandbox-app-em-testes.png`, `143-sb.mjs` |
| Selo com nome de 43 caracteres, 820 | nome com `text-overflow: ellipsis` (181 de 330 px), selo 68 px intacto, chip da mesa, abas e garçom (colapsado a 44 px) sem empurrão, sem rolagem horizontal. No 390 o nome quebra em 3 linhas e o selo fica ao lado | `nome-longo-820.png`, `nome-longo-390.png`, `143-long.mjs` |

**Dois modais (`?product=` com o aviso aberto).** O aviso fica por cima: os dois são `role="dialog"` com `z-index` 1300, e o do aviso vem depois no DOM. O foco vai para o aviso. O `Esc` fecha primeiro o aviso, e o produto continua aberto com o foco nele. O segundo `Esc` fecha o produto e tira o `?product=` da URL. Nada prende nada, nos dois formatos (390 e 1180). Nada a corrigir.

**Medidas (390 / 820 / 1180).**

- Faixa: `padding` 10 / 16 (início) / 18 (fim) / 10, `gap` 11, altura 52, nos três.
- `Saiba mais`: o botão visível mede 67 × 16 e o alvo medido por `elementFromPoint` é 45 px de altura × 84 de largura, nos três formatos (≥ 44).
- CTA `Entendi`: 52 px de altura (346 de largura no celular, 436 no 820, 480 no 1180).
- Aviso, celular e 820: padding 18/22/22, caixa do ícone 56, título 24 com margem 14, corpo 14 com margem 8, lista com margem 16, `gap` 10, item 12/14 com raio 14 e `gap` 12, CTA com margem 20. Aviso no 1180 (diálogo): padding 30/30/22, caixa 64, título 30 com margem 18, corpo 15, lista com margem 20, CTA com margem 24. Tudo bate com o `appTestingMetrics`.
- Título: `text-wrap: balance`. No celular quebra em `Este app está em` / `fase de testes`; em 820 e 1180 cabe em uma linha. Nenhuma palavra sozinha.

**Prints:** `aviso-{celular,tablet-pe,tablet-deitado}.png` e `aviso-{celular,tablet-deitado}-escuro.png`; `faixa-{celular,tablet-pe,tablet-deitado}.png` e `faixa-{celular,tablet-deitado}-escuro.png` (recorte do topo, com o selo no `HomeHeader` ou na `TableTopBar`).
**MP4:** `fluxo-celular.mp4` (17 s) e `fluxo-tablet-deitado.mp4` (18 s): primeira carga, aviso, `Entendi`, reload sem aviso, `Saiba mais`.

**Mudado nesta rodada:** o comentário do `listeners.forEach` em `app-testing-acknowledgement.ts` (o evento `storage` só chega nas outras abas), a pedido do review. Nenhum defeito encontrado, e nenhum outro código mudou. `typegen` + `tsc`, `eslint`, `prettier` e `next build` voltaram a passar depois disso; os greps 4 e 5 continuam vazios.

### O que NÃO foi verificado

- A adição real à sacola: o `POST /cart` da API local devolve 500 (`Unknown column 'order_id'` em `carts`, banco local desatualizado). A barra da sacola foi medida com `/api/client/cart**` mockado por `page.route`.
- Safari/WebKit e aparelho físico; só o Chromium do sistema.
- O evento `storage` entre abas (a flag gravada em outra aba).

### Correções aplicadas em review

- `app-testing-acknowledgement.ts`: a assinatura do `useSyncExternalStore` passou a ser `useMemo(() => subscribeTo(key), [key])`. Com a função criada a cada render, o React desassinava e reassinava o `storage` em todo render do `AppShell`, que acontece a cada mudança de rota, de sessão e de marca. Não era bug de correção, era trabalho à toa contra a recomendação do próprio React. Agora a reassinatura só acontece quando a chave muda.
- `AppTestingSheet.tsx`: o `ITEMS.map` com JSX de sete linhas violava a rule `componentes-e-estilos`, e virou pai + `AppTestingSheetList` + `AppTestingSheetItem`, no molde `TableTopBar` → `TableTopBarTabs` → `TableTopBarTab`. O tipo do item passou a ser o `AppTestingSheetItemContent`, exportado do item, e a copy continua no `AppTestingSheet`. A media query do degrau do `Overlay` foi para `sheet-desktop-media-query.ts` (`SHEET_DESKTOP_MEDIA_QUERY`), porque a lista e o aviso a usam. Isso também desfez o comentário de 140 colunas. As medidas e o DOM resultante são os mesmos.

## Follow-ups identificados em review

- **Baixa — chaves por movimentação sem poda no `localStorage`.** Cada mesa aberta no aparelho deixa `app_testing_acknowledged:<uuid>`, ao lado do `indoor:person:<uuid>` que já existia (`src/services/person-identity.ts`). No tablet fixo da mesa, as duas crescem sem limite. O risco de cota é remoto, a anos de distância, mas a poda deve ser conjunta, por exemplo apagando as chaves de movimentação que não são a corrente ao gravar uma nova.

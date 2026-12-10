# 124 — Banner da home com o chip da cozinha, e capas e descrição na marca resolvida

**Issue:** [#124](https://github.com/sgrande-delivery/delivery-indoor/issues/124)
**Feature:** [Banner, título do app e estado da cozinha na home da redesign](../spec.md) — issue #123
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** executada

## Objetivo

A home do cardápio da v2 ganha o banner do `MenuHero` do client. É a capa do app num cartão com gradiente, e no canto um chip diz se a **cozinha** está aberta ou fechada. O chip muda sozinho quando o PDV abre ou fecha a cozinha. No celular o banner fica acima da trilha de categorias. No tablet ele fica no topo da região que rola, com a capa de desktop. Para alimentar o banner e a task 02, a marca resolvida passa a ter `description`, `coverDesktopUrl` e `coverMobileUrl`.

## Contexto

- **Estado atual** (`origin/feat/indoor-v2` `081fc35`):
  - `MenuHomeScreen` (`src/components/menu/MenuHomeScreen.tsx:72-94`) monta o `MenuScreenLayout` com o aviso de releitura e a trilha no `header` (`:74-83`), e as trilhas na região (`:85-92`).
  - O carregando é o `MenuSkeleton` (`:43-45`), e ele é usado só pela home.
  - A `Branding` (`src/branding/branding.ts:12-17`) tem só `palette`, `paletteSource`, `title` e `logoThumbUrl`.
- **Cobre** RF-03 a RF-08 e as RN-01 a RN-04 e RN-06 a RN-13 da [spec](../spec.md). As decisões pendentes 1, 3 e 4 seguem o default: a copy "Cozinha aberta" e "Cozinha fechada", a capa de desktop primeiro no tablet, e o banner no topo da região que rola, com as medidas do token.
- **Referência visual:** `MenuHero.tsx` e `MenuHeroSkeleton.tsx` do `delivery-client` (`origin/master` `226c7e9f`, `src/components/menu/`), transcritos da célula `Início · aberto` e `Início · fechado` da página `Brasa Punch - Inicio`. Os tokens `menuHeroMetrics` já estão aqui (`src/theme/component-tokens.ts:685-716`), idênticos aos de lá, e **não são editados** (RN-13).
- **O que muda em relação ao client:**
  - A fonte do estado é `is_kitchen_open`, e não `is_open` (RN-01).
  - O estado tem um terceiro valor, `null`, que não desenha o chip (RN-02).
  - A capa vem por prop, porque cada formato passa a sua (RN-06).
  - Saem as pills de entrega.
  - A margem lateral no tablet é a do `tabletGutter`.
- **Tempo real sem código novo:**
  - O `RestaurantStateListener` (`src/App.tsx:31`) invalida o restaurante no `kitchen_state_changed` (`src/hooks/use-restaurant-state-socket.ts:33-59`).
  - O envio recusado grava `is_kitchen_open: false` (`src/components/cart/use-send-order.ts:143-148`).
  - Esta task **não registra `socket.on` nenhum** (RN-03).
- **Contrato** (já consumido, nada novo):
  - `Restaurant.is_kitchen_open: boolean`, `description: string`, `cover: Image | null` e `mobile_cover: Image | null` (`src/types/restaurant.ts:54,56,74-75`). `Image.imageUrl: string` (`src/types/image.ts:3`).
  - `App.description`, `App.cover_desktop_url` e `App.cover_mobile_url`, todos `string | null` (`src/types/app.ts:14,18-19`).
- **Armadilhas que valem aqui:**
  - O `tabletGutter` vai como **argumento à parte** do `styled` quando o estilo já tem bloco para a mesma media, porque espalhado no objeto ele apaga o bloco anterior (`src/components/menu/tablet-gutter.ts:9-13`).
  - Nada de `useMediaQuery` para escolher o formato (RN-07). O `useIsTabletShell` (`menu-scroller.ts:9-11`) responde `false` na hidratação e remontaria o banner.
  - `next/image` com host fora do `remotePatterns` (`next.config.ts:4-6`) lança no render. Ver o passo 6.
  - Aprendizado da #112: o `fetchApp` devolve `null` em falha, e o `useApp` cai no cache. Então `branding` pode resolver com o app nulo, e as capas caem no restaurante.

## Mudanças

### 1. A marca ganha descrição e capas

`src/branding/branding.ts` (alterado):

```diff
 export interface Branding {
   palette: BrandPalette;
   paletteSource: BrandingPaletteSource;
   title: string | null;
+  description: string | null;
   logoThumbUrl: string | null;
+  coverDesktopUrl: string | null;
+  coverMobileUrl: string | null;
 }
@@ export function createBranding(app: App | null, restaurant: Restaurant | null): Branding {
     title: firstText(app?.title, restaurant?.name),
+    description: firstText(app?.description, restaurant?.description),
     // o slot da barra tem 36px: a miniatura da loja vem antes da imagem cheia, mas depois do logo do app
     logoThumbUrl: firstText(app?.logo_url, restaurant?.image?.imageThumbUrl, restaurant?.image?.imageUrl),
+    coverDesktopUrl: firstText(app?.cover_desktop_url, restaurant?.cover?.imageUrl),
+    coverMobileUrl: firstText(app?.cover_mobile_url, restaurant?.mobile_cover?.imageUrl),
   };
 }
```

Os nomes e as cadeias são os do client (`src/branding/branding.ts:17-20,99-102` lá). Os três campos entram aqui, mesmo a `description` sendo lida só pela 02, para a 02 não tocar no resolvedor. O `defaultBranding` (`:65`) acompanha sozinho.

### 2. O painel do sandbox mostra os campos novos

`app/sandbox/_components/BrandPanel.tsx` (alterado): junto das linhas `título:` e `logo:` (`:142-147`), entram `descrição:`, `capa desktop:` e `capa celular:`, com o mesmo `?? 'ausente'`. É a forma de inspecionar a cadeia no navegador sem abrir o DevTools, como a #117 fez para o título e o logo.

### 3. `TabletOnly`, o par do `PhoneOnly`

`src/components/menu/TabletOnly.tsx` (novo):

```tsx
'use client';

import { styled } from '@mui/material/styles';
import { tabletShellMediaQuery } from '@/components/shell/shell-metrics';

// O par do `PhoneOnly`: o formato é escolhido por CSS, para os dois lados estarem no HTML do servidor e a hidratação não remontar.
const TabletOnly = styled('div')({
  display: 'none',
  [`@media ${tabletShellMediaQuery}`]: {
    display: 'block',
  },
});

export default TabletOnly;
```

### 4. `MenuHero` e `MenuHeroSkeleton`

`src/components/menu/MenuHero.tsx` (novo) é a tradução do `MenuHero` do client. A estrutura é a de lá: `Wrapper` › `Card` › `Cover` + `Overlay` + `Status` (`StatusDot` com `StatusDotPulse` e `StatusDotCore`). O que muda:

```tsx
const OPEN_LABEL = 'Cozinha aberta';
const CLOSED_LABEL = 'Cozinha fechada';

export interface MenuHeroProps {
  /** A capa já escolhida para o formato (RN-06); `null` deixa o cartão na superfície inversa. */
  coverUrl: string | null;
  /** `null` é "não sei": sem chip (RN-02). */
  isKitchenOpen: boolean | null;
  /** O `sizes` do `next/image` para o formato em que este banner monta. */
  sizes: string;
}
```

- **Margem.** O `Wrapper` mantém `paddingBlockStart` e `paddingInline` do token, que no celular são 18 (o `phoneGutter`). No tablet, `tabletGutter('paddingInline')` entra como segundo argumento do `styled`.
- **Capa.** A `Cover` é `styled(Image)` com `fill`, `alt=""`, `sizes={sizes}` e **sem `priority`**: o `next/image` fica em `loading="lazy"`, e o banner do formato escondido (`display: none`) não é baixado (RN-07). A escala de cinza entra só com `isKitchenOpen === false`. Sem `coverUrl`, a `<Image>` não monta.
- **Chip.** Com `isKitchenOpen === null`, o `Status` não monta. Com `true`, ele vai com fundo `theme.vars.palette.secondary.main`, texto `secondary.contrastText` e o ponto em `success.main`. Com `false`, vai com fundo `error.main`, texto `common.white` e sem ponto. As medidas são do `menuHeroMetrics`, e nenhum hex fica no componente (RN-11).
- **Pulso.** O `keyframes` e o corte de `prefers-reduced-motion: reduce` vêm do client como estão.
- **Sem toque.** O `Overlay` e o `Status` ficam com `pointerEvents: 'none'`. O banner não é link nem botão (RN-10).
- **Sai do client:** `deliveryTime`, `hasFreeDelivery`, `Content`, `Meta`, `MetaItem` e o `useBranding()` de dentro. Os tokens `meta*` e `content*` continuam no `component-tokens.ts`, sem uso aqui, porque o arquivo é vendorado.
- **JSDoc** no componente: por que a cozinha e não a loja, o `null`, e por que sem `priority`.

`src/components/menu/MenuHeroSkeleton.tsx` (novo) é o port do client. Leva o mesmo `Wrapper` (margem do token, mais o `tabletGutter`) e um `Skeleton` com `height={menuHeroMetrics.height}` e `radius={menuHeroMetrics.radius}`, `aria-hidden`.

### 5. A home monta um banner por formato

`src/components/menu/MenuHomeScreen.tsx` (alterado):

```diff
+const PHONE_COVER_SIZES = `(max-width: ${appShellMetrics.maxInlineSize}px) 100vw, ${appShellMetrics.maxInlineSize}px`;
+const TABLET_COVER_SIZES = '100vw';
+
 const MenuHomeScreen: React.FC = () => {
   const home = useMenuHome();
   const screen = useQueryScreenState(home.products);
+  const branding = useBranding();
+  const restaurant = useRestaurant();
+  // A mesma leitura que trava o envio (`use-send-block.ts:29`): o chip e o CTA não divergem (RN-01).
+  const isKitchenOpen = restaurant.data?.is_kitchen_open ?? null;
   const { categories } = home;
@@
     <MenuScreenLayout
       header={
         <>
+          <PhoneOnly>
+            {branding ? (
+              <MenuHero
+                coverUrl={branding.coverMobileUrl ?? branding.coverDesktopUrl}
+                isKitchenOpen={isKitchenOpen}
+                sizes={PHONE_COVER_SIZES}
+              />
+            ) : (
+              <MenuHeroSkeleton />
+            )}
+          </PhoneOnly>
           {screen.isRefreshFailed && (
@@
       <Root>
+        <TabletOnly>
+          {branding ? (
+            <MenuHero
+              coverUrl={branding.coverDesktopUrl ?? branding.coverMobileUrl}
+              isKitchenOpen={isKitchenOpen}
+              sizes={TABLET_COVER_SIZES}
+            />
+          ) : (
+            <MenuHeroSkeleton />
+          )}
+        </TabletOnly>
         <HomeOfferRail {...home.offers} />
```

O `appShellMetrics.maxInlineSize` (480, `component-tokens.ts:681-683`) é a largura máxima da moldura do celular (`AppShell.tsx:46-57`). Um comentário curto no arquivo diz por que o banner monta duas vezes: um nó só não ocupa as duas posições sem hook de media query (RN-07). A ordem no celular fica banner → aviso → trilha, e a 02 põe o cabeçalho acima do banner.

### 6. O skeleton da home ganha o banner

`src/components/menu/MenuSkeleton.tsx` (alterado): `<PhoneOnly><MenuHeroSkeleton /></PhoneOnly>` antes da `ChipRow` (`:27`), e `<TabletOnly><MenuHeroSkeleton /></TabletOnly>` entre a `ChipRow` e a primeira `HomeRailSkeleton` (`:31-32`). A forma do carregando fica a da tela de cada formato (RF-07).

### 7. Medir o host das imagens antes de dar por pronto

Conferir o host de `cover_desktop_url` e `cover_mobile_url` do app de mesa de teste local e de `cover.imageUrl` e `mobile_cover.imageUrl` do restaurante 1, contra `s3.sa-east-1.amazonaws.com/sg-delivery/**` (`next.config.ts:4-6`). Registrar o resultado na seção "Implementação". **Se algum host estiver fora, parar e levar ao dev**, sem trocar para `<img>`, sem `unoptimized` e sem alargar o `remotePatterns` por conta própria.

## Testes

Não há suíte automatizada. A verificação é manual e reprodutível. O ambiente local está na memória do harness (`indoor-v1v2-qa-harness`): API em `http://127.0.0.1:8095/api/client/`, restaurante 1, mesa aberta `88d619b7-d94f-445c-9d3d-cd6dbc30fa1f`, e o app de mesa de teste da #112 (`0193f0a1-1120-7000-8000-000000000112`, recriar se o banco não tiver) com capas.

- `npx next typegen && npx tsc --noEmit` sem erros.
- `npx eslint src app scripts` sem erro novo em relação à base.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/ npx next build` concluindo.
- **Roteiro no navegador** (`next dev` com as mesmas vars mais `NEXT_PUBLIC_APP_ID`), em `/?session=88d619b7-d94f-445c-9d3d-cd6dbc30fa1f`:
  1. **Celular (390 × 844), cozinha aberta.** O banner aparece acima da trilha, com a capa de celular do app, o chip "Cozinha aberta" em `secondary` e o ponto verde pulsando.
  2. **Fechar a cozinha** pelo banco ou pelo PDV, com o evento emitido. O chip vira "Cozinha fechada" em `error`, sem ponto, e a capa fica cinza, sem recarga. Reabrir volta.
  3. **Tablet deitado (1180 × 820) e em pé (820 × 1180).** O banner aparece abaixo da trilha fixa, com a capa de desktop do app e alinhado à margem da grade (24 deitado, 22 em pé). Ele rola com a região, e a trilha fica.
  4. **Respiro**, medido com `getBoundingClientRect` nos três formatos: trilha → banner no tablet, banner → trilha no celular, banner → rótulo "Ofertas". Comparar com o ritmo do formato (memória `visual-spacing-details`).
  5. **Aba de rede, cache limpo.** No celular sai uma requisição de capa só, a de celular. No tablet, só a de desktop.
  6. **Fallbacks:**
     - App sem capas → a capa do restaurante.
     - Sem `NEXT_PUBLIC_APP_ID` → as capas do restaurante.
     - Sem capa em nenhum dos dois → cartão escuro com o chip, sem `<img>`.
  7. **`/restaurants` bloqueado** (DevTools → Request blocking, recarregar). O banner aparece sem chip, e nenhuma tela de erro aparece por causa disso.
  8. **Carga a frio com rede lenta (Slow 3G).** O skeleton tem o retângulo do banner na posição do formato, e não aparece quadro com uma capa de outra fonte antes da capa resolvida. O cartão escuro com o chip pode aparecer enquanto a imagem baixa.
  9. **Sem mesa:** `/` sem `session` → "Ver o cardápio". O banner e o chip aparecem iguais.
  10. **Escuro e movimento:** modo escuro legível, e `prefers-reduced-motion: reduce` (DevTools → Rendering) sem pulso.
  11. **Envio recusado:** com a cozinha fechada no servidor e o chip ainda aberto (sem o evento), enviar a sacola. O chip fecha junto com o CTA.
- **Evidência:** prints do celular aberto e fechado e dos dois tablets. Vídeo MP4 da troca aberta → fechada pelo socket (memória `evidence-as-video`).

## Critérios de aceitação

- [ ] A `Branding` tem `description`, `coverDesktopUrl` e `coverMobileUrl`, cada um com fallback para o restaurante pelo `firstText`. O `grep -rnE "restaurant(\.data)?\??\.(cover|mobile_cover|description)\b" src app` não acha leitura fora de `src/branding/`.
- [ ] Celular: o banner acima da trilha de categorias, com a capa `coverMobileUrl ?? coverDesktopUrl`.
- [ ] Tablet (em pé e deitado): o banner é o primeiro item da região que rola, abaixo da trilha fixa, com a capa `coverDesktopUrl ?? coverMobileUrl` e a margem do `tabletGutter`.
- [ ] Chip com `is_kitchen_open: true`: "Cozinha aberta", fundo `secondary` da marca e ponto `success` pulsando. Com `false`: "Cozinha fechada", fundo `error`, sem ponto, capa em cinza. Sem estado conhecido: nenhum chip.
- [ ] Fechar e reabrir a cozinha com a home aberta troca o chip sem recarga, sem nenhum `socket.on` novo no diff.
- [ ] Na aba de rede, cada formato baixa só a capa dele.
- [ ] Com `branding === null`, o lugar do banner é skeleton. O `MenuSkeleton` tem o banner na posição de cada formato.
- [ ] Sem capa nos dois, o cartão aparece na superfície inversa com o chip, sem `<img>`.
- [ ] Nada de `src/components/ui/` nem `src/theme/` alterado. Nenhum hex no `MenuHero`.
- [ ] O host das capas está medido e registrado na "Implementação" (passo 7).
- [ ] `npx tsc --noEmit` sem erros.
- [ ] `npx next build` concluindo com as vars de restaurante injetadas.

## Fora de escopo

- **O cabeçalho de identidade** (logo, título e descrição no celular): é a [#125](./125-menu-home-identity-header.md). Esta task só deixa a `description` pronta na marca.
- **Pills de tempo de entrega, "Entrega grátis" e tempo de preparo** (decisão pendente 2).
- **O hero no `/menu` e no `/search`.**
- **Ação no banner.**
- **Mudar a `TableTopBar`, o `use-send-block` ou o `RestaurantStateListener`.**
- **Editar tokens ou primitivos do DS** (`src/theme/`, `src/components/ui/`).
- **A `master`.**

## Branch

`task/124-menu-home-hero-kitchen-chip`, cortada de `origin/feat/indoor-v2` (`081fc35`) em 2026-12-10, no checkout normal.

## Implementação

**Concluída em:** 2026-12-10

### O que mudou por arquivo

- `src/branding/branding.ts`: `Branding` ganha `description`, `coverDesktopUrl` e `coverMobileUrl`, com as cadeias do client via `firstText`.
- `app/sandbox/_components/BrandPanel.tsx`: linhas `descrição:`, `capa desktop:` e `capa celular:` com `?? 'ausente'`.
- `src/components/menu/TabletOnly.tsx` (novo): par do `PhoneOnly`.
- `src/components/menu/MenuHero.tsx` (novo): `coverUrl`, `isKitchenOpen: boolean | null` e `sizes` por prop. Sem `priority`, `tabletGutter('paddingInline')` como argumento à parte, chip só com estado conhecido, cores só por `theme.vars.palette`, sem `socket.on`.
- `src/components/menu/MenuHeroSkeleton.tsx` (novo): `Wrapper` com margem do token mais `tabletGutter`.
- `src/components/menu/MenuHomeScreen.tsx`: lê `useBranding()` e `useRestaurant()`; `isKitchenOpen = restaurant.data?.is_kitchen_open ?? null`; banner em `PhoneOnly` no início do `header` (antes do aviso e da trilha) e em `TabletOnly` no começo do `Root`; skeleton quando `branding === null`.
- `src/components/menu/MenuSkeleton.tsx`: `PhoneOnly` com o skeleton do banner antes da `ChipRow`, `TabletOnly` depois dela.

### Decisões que tomei por conta própria

- O estilo do `Cover` recebe `isClosed` (`isKitchenOpen === false`) em vez do `isOpen` do client, para o `null` não ganhar cinza.
- O `Status` mantém a prop `isOpen`, só é montado com estado conhecido.
- O comentário sobre o banner montar duas vezes é um `{/* */}` no `header` do JSX.

### Verificação

Implementador (`indoor-agent`): `npx next typegen && npx tsc --noEmit` e `npx eslint src app scripts` sem erros (um erro de prettier no `BrandPanel` foi corrigido).

Verificado pelo orquestrador, em 2026-12-10, na branch:

- `npx next typegen && npx tsc --noEmit`: exit 0.
- `npx eslint src app scripts`: exit 0. Só o aviso de versão do `eslint-plugin-react`, que já existia.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-… NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/ npx next build`: compilado, 12/12 páginas estáticas, e nenhum `api.sgrande.delivery` no `.next/static`.
- Review (`code-reviewer-typescript`): aprovado, sem bloqueante. As três decisões acima foram endossadas.

### Validação no navegador (2026-12-10)

O ambiente foi montado assim:

- **Navegador:** `next dev` na 3461, com Playwright e o Chromium do sistema.
- **API local:** na 8095. O checkout da `delivery-api` estava na branch de outra sessão (`fix/2082-board-payment-print-role`).
- **Restaurante e mesa:** restaurante 1, mesa `88d619b7-…`.
- **App de mesa temporário:** `0193f0a1-1230-7000-8000-000000000124` ("Mesa QA 123"), com capa de desktop, capa de celular e logo de outras lojas, cores `#1565c0`/`#2e7d32`. Foi apagado no fim.
- **Socket:** um stub do `delivery-socket-api` na 3463 (`socket.io` 4.8.3), que emite `kitchen_state_changed` no `/client` sob demanda.

| Roteiro | Resultado |
|---|---|
| 1. Celular 390 × 844, aberta | Banner acima da trilha, com a capa de celular do app (`155134…jpg`). Chip "Cozinha aberta" em `rgb(46,125,50)`, que é o `--mui-palette-secondary-main` do app (`#2E7D32`). Ponto com `animation 1.6s` |
| 2. Fechar e reabrir pelo socket | O chip vira "Cozinha fechada" e a capa ganha `grayscale(0.6)` cerca de 0,5 s depois do evento, sem recarga, e volta. Vídeos `124-chip-cozinha-celular.mp4` e `124-chip-cozinha-tablet-deitado.mp4` |
| 3. Tablet deitado e em pé | O banner é o primeiro item da região, abaixo da trilha fixa, com a capa de desktop (`171603…jpg`). A margem é 24 deitado e 22 em pé, e o cartão tem 180 de altura e raio 26 |
| 4. Respiro (`getBoundingClientRect`) | **Celular:** topo → banner 4 (até a 125 pôr o cabeçalho acima), banner → chip da trilha 14, trilha → "Mais pedidos" 16. **Tablet:** chip da trilha → banner 20 (16 da trilha + 4 do token), banner → "Mais pedidos" 16. O restaurante 1 não tem ofertas de mesa, então "Ofertas" não aparece |
| 5. Aba de rede | No celular, só a capa de celular foi pedida ao `/_next/image`. Nos dois tablets, só a de desktop |
| 6. Fallbacks | App com `cover_desktop_url: null` e `cover_mobile_url: "  "`: as capas do restaurante (`10075820…png` no celular, `10124120…png` no tablet). App com 404: a marca inteira do restaurante, com o chip na secundária dele (`#E0A82E`). Sem capa nos dois: cartão `rgb(28,23,20)` com o chip, sem `<img>` |
| 7. `/restaurants` com 500 | Banner com a capa do app e sem chip. Nenhuma tela de erro |
| 8. Marca pendente | `/restaurants` atrasado 14 s: as trilhas ("Mais pedidos", "Pasteis") na tela e o lugar do banner em skeleton, nos dois formatos |
| 9. Sem mesa | `/` → "Ver o cardápio": banner e chip iguais |
| 10. Escuro e movimento | O escuro está legível (`phone-dark.png`). Com `prefers-reduced-motion: reduce`, o pulso fica `animation: none` |
| 11. Envio recusado | **Não validado.** O `POST /cart` da API local responde 500 (`Unknown column 'order_id'` em `carts`): o banco local não tem a migration que a branch do checkout da API espera. Não rodei migration em banco compartilhado. O caminho (`use-send-order.ts:143-148` → `setQueryData` no restaurante) é da #22 e não mudou, e o chip lê a mesma query |

**Host das imagens (passo 7):**

- As capas e o logo do restaurante 1 e as URLs do app de teste ficam em `https://s3.sa-east-1.amazonaws.com/sg-delivery/upload/images/…`, dentro do `remotePatterns`.
- Uma capa com `?v=<timestamp>`, como o `UploadAppCoverUseCase` grava, passou pelo `next/image` com 200 nos dois formatos, sem erro.

**Medida de tempo:** a API local responde perto de 5 s por requisição. Numa das cargas, o `/apps` estourou o timeout de 5 s do `fetchApp` e caiu na marca do restaurante, como a #112 prevê. Não é efeito desta task.

## Follow-ups identificados em review

- **[média, resolvido na spec] O roteiro 8 e a RN-08 prometiam mais do que a capa `lazy` entrega.** A marca resolve, o cartão aparece com o gradiente e o chip, e a capa só entra quando termina de baixar. Isso não muda com `priority`, porque a URL só existe depois do `/restaurants` e do `/apps/{id}`. Ficou a saída (a): o critério da spec e o passo 8 desta task passam a dizer "nenhum quadro com a imagem de outra fonte", que é o porquê da RN-08. O cartão escuro com o chip enquanto a imagem baixa é um estado legível. Se o produto quiser o skeleton até o `onLoad`, é ajuste à parte.
- **[baixa, medido] Host da capa do app.** Medido no navegador: ver "Host das imagens" acima. Texto original: Medido em review na API local (8095): as `cover.imageUrl` e `mobile_cover.imageUrl` do restaurante 1 estão em `https://s3.sa-east-1.amazonaws.com/sg-delivery/upload/images/…`, dentro do `remotePatterns`. O app de mesa de teste `0193f0a1-…-000000000112` não existe mais no banco local (404 `app_not_found`). A capa do app sai do mesmo `Storage::url` do disco padrão que o `Image::getImageUrlAttribute` usa (`UploadAppCoverUseCase.php:80`, com `use_path_style_endpoint: true`), mais `?v=<timestamp>`. O padrão não restringe `search` (`match-remote-pattern.js:46`), então deve passar. Confirmar no roteiro do navegador com um app de mesa que tenha capa.
- **[baixa] `TABLET_COVER_SIZES = '100vw'` superestima a largura no tablet deitado.** A coluna da sacola fica ao lado da região (`AppShell.tsx`, `CartColumnSlot`), então o `next/image` escolhe uma variante maior que o necessário. Só custa peso, não quebra nada. O valor foi pedido pela task, por isso fica aqui como possível ajuste.

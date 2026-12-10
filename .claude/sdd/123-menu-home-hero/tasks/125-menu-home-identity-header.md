# 125 — Cabeçalho de identidade da home no celular: logo, título e descrição do app

**Issue:** [#125](https://github.com/sgrande-delivery/delivery-indoor/issues/125)
**Feature:** [Banner, título do app e estado da cozinha na home da redesign](../spec.md) — issue #123
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** [124](./124-menu-home-hero-kitchen-chip.md)
**Status:** pendente

## Objetivo

No celular, a home da v2 ganha o cabeçalho de identidade do `HomeHeader` do client, acima do banner da 124. Ele traz o logo do app num círculo com anel na cor do estado da cozinha, o título do app como `<h1>` da página e a descrição sob ele. No tablet o cabeçalho não aparece, porque a `TableTopBar` já mostra o logo e o título. Com isso a home do celular fica na ordem do client: identidade → banner → trilha de categorias.

## Contexto

- **Estado esperado ao começar**, depois da 124:
  - O `MenuHomeScreen` lê `useBranding()` e `isKitchenOpen` (`boolean | null`) e monta, no `header`, um `<PhoneOnly>` com o banner (ou o `MenuHeroSkeleton`) antes do aviso e da trilha.
  - A `Branding` já tem `description` (`src/branding/branding.ts`, mudança 1 da 124).
  - O `MenuSkeleton` já tem o `MenuHeroSkeleton` por formato.
  - Conferir as linhas na branch da 124, porque esta task é cortada dela.
- **Cobre** RF-01, RF-02 e RF-07 (a parte do celular), e as RN-02, RN-04, RN-05, RN-07, RN-08, RN-11 e RN-13 da [spec](../spec.md).
- **Referência visual:** `src/components/home/HomeHeader.tsx` e `HomeHeaderSkeleton.tsx` do `delivery-client` (`origin/master` `226c7e9f`), da célula `Início · aberto` e `Início · fechado`. Os tokens `homeHeaderMetrics` (`src/theme/component-tokens.ts:730-744`) e `homeHeaderSkeletonMetrics` (`:795-801`) já estão aqui, e **não são editados** (RN-13). O JSDoc do token explica por que o quadro do logo é `content-box` (`:718-729`).
- **O que muda em relação ao client:**
  - Os dados chegam por prop, e não pelo `useBranding()` de dentro, porque aqui ele pode ser `null` e o screen decide entre o real e o skeleton.
  - O logo é o `logoThumbUrl` (RN-05).
  - O anel tem um terceiro estado, neutro (RN-02).
  - Sai o `AppTestingBadge`, fora do escopo desde a #112.
- **Por que só no celular:** no tablet, a `TableTopBar` (`src/components/shell/AppShell.tsx:145-149` → `TableTopBar`) já mostra o nome e o logo com a mesma marca. Repetir os dois logo abaixo dela gastaria altura do tablet deitado sem informação nova (spec, RF-05). No tablet, o estado da cozinha fica só no chip do banner.
- **Armadilhas que valem aqui:**
  - O `HomeHeader` em `display: none` no tablet não pode baixar o logo. Por isso a `Image` vai **sem `priority`**, pelo mesmo motivo das capas da 124 (RN-07).
  - O `<h1>` some junto no tablet. Lá, nenhuma outra tela da home tem `h1`, e isso é aceito: o nome está na barra.

## Mudanças

### 1. `HomeHeader`

`src/components/menu/HomeHeader.tsx` (novo) é a tradução do `HomeHeader` do client. A estrutura é a de lá: `Root` (`header`) › `LogoFrame` (`content-box`, com o anel) › `Logo`, e `Text` › `NameRow` › `Name` (`h1`) + `Description`.

```tsx
export interface HomeHeaderProps {
  title: string | null;
  description: string | null;
  /** A miniatura da marca (`logoThumbUrl`): o círculo tem 46px (RN-05). */
  logoUrl: string | null;
  /** `null` é "não sei": o anel fica neutro (RN-02). */
  isKitchenOpen: boolean | null;
}
```

- **Anel:** `success.main` com `true`, `error.main` com `false` e `surface.line` com `null`. Todos vêm de `theme.vars.palette`, sem hex (RN-11).
- **Logo:** `styled(Image)` com `objectFit: 'cover'`, `fill`, `sizes={`${homeHeaderMetrics.logoSize}px`}`, `alt=""` e **sem `priority`**. Sem `logoUrl`, o círculo fica vazio, na cor `surface.card`, sem iniciais nem placeholder.
- **Texto:** sem `title`, a `NameRow` não monta. Sem `description`, a `Description` não monta. O `Name` é `h1` em `fontFamilies.display`, com tamanho e peso do token e tinta `surface.ink`. A `Description` usa `fontFamilies.text` e tinta `surface.muted`.
- **`NameRow`:** continua `flex` com `gap: nameGap`, mesmo sem o selo, para um sync futuro com o client não reestruturar a linha. Um comentário diz isso.
- **JSDoc** no componente: por que só no celular, a miniatura, o anel de três estados e a ausência do selo.

`src/components/menu/HomeHeaderSkeleton.tsx` (novo) é o port do client como está: um círculo de `homeHeaderSkeletonMetrics.logoSize` e duas barras com a altura da linha do nome e da descrição, `aria-hidden`.

### 2. A home do celular abre com a identidade

`src/components/menu/MenuHomeScreen.tsx` (alterado): no `<PhoneOnly>` que a 124 pôs no `header`, o cabeçalho entra **antes** do banner.

```diff
           <PhoneOnly>
-            {branding ? (
-              <MenuHero … />
-            ) : (
-              <MenuHeroSkeleton />
-            )}
+            {branding ? (
+              <>
+                <HomeHeader
+                  title={branding.title}
+                  description={branding.description}
+                  logoUrl={branding.logoThumbUrl}
+                  isKitchenOpen={isKitchenOpen}
+                />
+                <MenuHero … />
+              </>
+            ) : (
+              <>
+                <HomeHeaderSkeleton />
+                <MenuHeroSkeleton />
+              </>
+            )}
           </PhoneOnly>
```

O `TabletOnly` da região não muda.

### 3. O skeleton do celular ganha a identidade

`src/components/menu/MenuSkeleton.tsx` (alterado): no `<PhoneOnly>` da 124, o `HomeHeaderSkeleton` entra antes do `MenuHeroSkeleton`.

## Testes

Não há suíte automatizada. O ambiente é o da 124: API local na 8095, restaurante 1, mesa `88d619b7-d94f-445c-9d3d-cd6dbc30fa1f` e o app de mesa de teste com título, descrição e logo.

- `npx next typegen && npx tsc --noEmit` sem erros.
- `npx eslint src app scripts` sem erro novo em relação à base.
- `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/ npx next build` concluindo.
- **Roteiro no navegador**, em `/?session=88d619b7-d94f-445c-9d3d-cd6dbc30fa1f`:
  1. **Celular (390 × 844), cozinha aberta.** De cima para baixo: o círculo do logo do app com o anel verde, o título do app e a descrição. Depois o banner com o chip, e depois a trilha de categorias.
  2. **Fechar a cozinha** (evento emitido). O anel fica vermelho junto com o chip do banner, sem recarga. Reabrir volta.
  3. **`/restaurants` bloqueado.** O anel fica neutro, e o título e a descrição continuam, com a marca do app.
  4. **Fallbacks:**
     - App sem logo → a miniatura do restaurante.
     - App sem descrição → a do restaurante.
     - App e restaurante sem logo → círculo vazio, sem `<img>`.
     - Título vazio nos dois → sem linha de nome, sem buraco.
  5. **Tablet deitado e em pé.** Nenhum cabeçalho de identidade, e o banner da 124 continua igual. Na aba de rede, o logo do `HomeHeader` (o `/_next/image?url=…&w=…` do logo) não é baixado.
  6. **Respiro**, medido com `getBoundingClientRect`: topo → logo, logo → banner, banner → trilha. Comparar com o `homeHeaderMetrics` (8 em cima, 6 embaixo) e com o `wrapperPaddingBlockStart` do banner (4).
  7. **Carga a frio (Slow 3G).** O skeleton do celular tem o círculo e as duas barras acima do retângulo do banner.
  8. **Modo escuro.** O título em `ink` e a descrição em `muted` do esquema escuro, e o círculo vazio em `card`.
  9. **Leitor de tela** (árvore de acessibilidade do DevTools). Um `h1` com o título, e o logo sem nome acessível (`alt=""`).
- **Evidência:** prints do celular aberto, fechado e com o anel neutro. Vídeo MP4 da troca do anel junto com o chip pelo socket.

## Critérios de aceitação

- [ ] Celular: a ordem é cabeçalho de identidade → banner → aviso de releitura (quando houver) → trilha de categorias.
- [ ] Anel `success` com a cozinha aberta, `error` com ela fechada e `surface.line` sem estado conhecido. Ele muda junto com o chip do banner, sem recarga.
- [ ] Título do app em `<h1>`, descrição sob ele, e logo da miniatura (`logoThumbUrl`), cada um com fallback para o restaurante. Sem um deles, nada de placeholder nem buraco.
- [ ] Tablet (em pé e deitado): nenhum cabeçalho de identidade visível, e o logo do cabeçalho não é baixado.
- [ ] Com `branding === null`, o lugar do cabeçalho é o `HomeHeaderSkeleton`. O `MenuSkeleton` do celular tem o círculo e as duas barras acima do banner.
- [ ] Nada de `src/components/ui/` nem `src/theme/` alterado. Nenhum hex no `HomeHeader`. Sem `AppTestingBadge`.
- [ ] `npx tsc --noEmit` sem erros.
- [ ] `npx next build` concluindo com as vars de restaurante injetadas.

## Fora de escopo

- **O banner, o chip e os campos da marca:** são da [124](./124-menu-home-hero-kitchen-chip.md).
- **Cabeçalho de identidade no tablet** ou qualquer mudança na `TableTopBar`.
- **O selo `Teste` (`AppTestingBadge`)** e o `environment` do app.
- **Iniciais ou placeholder para logo ausente.**
- **Ação no cabeçalho** (link para informações da loja, horários e redes sociais).
- **A `master`.**

## Branch

`task/125-menu-home-identity-header`, base sugerida: `task/124-menu-home-hero-kitchen-chip`, com os commits locais da 124, enquanto ela não mergear na `feat/indoor-v2`.

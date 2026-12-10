# 02 — Home do cardápio: ver todos nas trilhas de categoria e de ofertas

**Issue:** [#131](https://github.com/sgrande-delivery/delivery-indoor/issues/131)
**Feature:** [Home do cardápio paginada: uma trilha por categoria, com ver todos](../spec.md) — issue #129
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 01 ([#130](./130-menu-home-category-rails.md))
**Status:** pendente

## Objetivo

O cabeçalho da trilha de categoria ganha "Ver todos" quando a resposta dela traz `meta.has_more: true`, e o link leva à listagem paginada da categoria. O cabeçalho de "Ofertas" ganha "Ver todas" pela mesma regra, e o link leva à busca só com promoções, na ordem da trilha. A home vira vitrine com saída explícita para a lista completa, sem prometer mais do que o servidor tem.

## Contexto

### Estado atual (depois da #130)

- `src/components/menu/HomeSectionHeader.tsx:7-19` — só `id`, `title` e `compact`. O slot de link do `delivery-client` não veio na porta da #41, porque não havia destino.
- `src/components/menu/MenuSection.tsx` — depois da #130, usa o `HomeSectionHeader` nos estados de erro e de conteúdo, e tem `rail.hasMore` do `useCategoryRail` (`src/components/menu/use-category-rail.ts`).
- `src/services/menu.ts:27-34` — `fetchOfferProducts(limit)` devolve `response.data.data` e descarta o `meta`, então a tela não tem como saber se há mais de 8 ofertas.
- `src/components/menu/use-menu-home.ts:62-67` — a query de ofertas tem `select: selectHomeOffers` (`home-offers.ts:40-42`) e vira `HomeRail<HomeOffer>` pelo `toRail` (`home-rail.ts`, depois da #130).
- `src/components/menu/HomeOfferRail.tsx:14-19,38` — props `{ items, isLoading, isError, onRetry }` e `HomeSectionHeader compact`.
- `src/routes/app-routes.ts:10-12` — `categoryRouteHref(categoryId)`, o único lugar que monta `/menu?category=<id>`.
- `src/helpers/search-params.ts` — `emptySearchFilters` (`:39-46`) e `buildSearchHref(filters)`, que omite o `sort` padrão (`best_selling`) e escreve `only_offers=1`. `/search?only_offers=1` sem termo já é resultado, e não entrada (`hasActiveSearch`).
- `src/theme/component-tokens.ts:1217-1224` — `homeSectionMetrics` (link 12 / bold / 1,2, raio `sm`), vendorado do client com o comentário "Só o `ver todos`". `focusRing` em `src/theme/interaction.ts:18-23`. `controlSizes.md.height` é o alvo de 44.
- `src/components/menu/MenuSectionHeader.tsx:12-26` — `display: flex`, `alignItems: baseline`, `justifyContent: space-between`. O título fica à esquerda e o link à direita.

### Fonte do componente

`delivery-client`, `origin/feat/app-v2` @ `ceed49a9`, `src/components/home/HomeSectionHeader.tsx`: `actionLabel?`/`actionHref?`, `Action = styled(Link)` com `flexShrink: 0`, `borderRadius: homeSectionMetrics.linkRadius`, `fontFamily: fontFamilies.text`, `fontSize: pxToRem(homeSectionMetrics.linkFontSize)`, `fontWeight`/`lineHeight` de `homeSectionMetrics`, `color: theme.vars.palette.brand.text` e `&:focus-visible` com `outline: ${focusRing.width}px solid ${theme.vars.palette.surface.ink}` e `outlineOffset: focusRing.offset`. O link só renderiza com `actionHref && actionLabel`. **Tradução para a mesa:** o client não tem alvo de 44px nesse link, e aqui ele é obrigatório (RN-10). O resto porta igual, e o arquivo fica em `src/components/menu/`, fora do DS.

### Requisitos cobertos

RF-06, RF-07 e as RN-02, RN-04, RN-08, RN-10, RN-11 e RN-12 da [spec](../spec.md). Referência de design: canvas [Brasa Punch](https://claude.ai/code/artifact/00f39abb-79e7-4225-ab1a-18a339df7e41), artboard `Brasa Punch - Catalogo` (posição e peso do "ver todos" no cabeçalho de seção). Token vem do tema em código.

### Decisões (das pendentes da spec, com o default adotado)

- **Link só com `has_more`** (decisão 4). A chip da categoria continua levando à listagem de qualquer jeito.
- **Copy:** "Ver todos" nas categorias, "Ver todas" em "Ofertas" (decisão 5; a segunda é derivada e precisa de confirmação no review). Constantes num lugar só, em `src/components/menu/menu-copy.ts`.
- **"Mais pedidos" sem link** (RN-08).

### Armadilhas

- **`has_more` da mesma resposta, nunca conta local** (RN-02). Não comparar `items.length` com o limite: o `select` tira os desativados e mostraria "Ver todos" errado, para mais ou para menos. Não usar o `products_count` da categoria.
- **O `select` de ofertas descarta itens** (`toOffer` devolve `null` sem desconto visível, `home-offers.ts:22-38`). O `hasMore` vem do `meta` da resposta, e não do tamanho da lista filtrada.
- **O alvo de 44 não pode mexer no respiro.** O cabeçalho alinha por `baseline`. Um link com `minBlockSize: 44` dentro do fluxo aumenta a altura do cabeçalho e empurra a trilha. Medir antes e depois. Se mudar, a área de toque cresce por pseudo-elemento (`&::before { content: ''; position: absolute; inset-block: calc((12px*1.2 - 44px) / 2) …}` com o link `position: relative`), e não pela caixa.
- **Anel de foco cortado.** O cabeçalho tem `paddingInline` (`menuSectionMetrics.headerPaddingInline` + `tabletGutter`). O anel do link (offset 2) cabe dentro dele. Conferir com Tab no tablet, onde o gutter muda.
- **Cor da marca em runtime** (RN-11). `brand.text` sai de `theme.vars`, e nunca de hex. Testar com o restaurante de outra cor.

## Mudanças

### 1. Slot de link no cabeçalho

`src/components/menu/HomeSectionHeader.tsx` (alterado):

```ts
export interface HomeSectionHeaderProps {
  id: string;
  title: string;
  compact?: boolean;
  actionLabel?: string;
  actionHref?: string;
}
```

`Action = styled(Link)` (o `Link` do `next/link`) com a anatomia do client (seção "Fonte do componente") mais o alvo de 44px. O link renderiza só com `actionHref && actionLabel`. O comentário do client ("o `ver todos` do design só aparece quando existe destino") vem junto, atualizado: agora há destino.

### 2. Copy

`src/components/menu/menu-copy.ts` (alterado): `+ export const SEE_ALL_LABEL = 'Ver todos';` e `+ export const SEE_ALL_OFFERS_LABEL = 'Ver todas';`.

### 3. Link na trilha de categoria

`src/components/menu/MenuSection.tsx` (alterado): no estado de conteúdo, `HomeSectionHeader` recebe `actionLabel={SEE_ALL_LABEL}` e `actionHref={categoryRouteHref(category.id)}` **quando `rail.hasMore`**. No estado de erro, nunca.

### 4. `has_more` das ofertas

`src/services/menu.ts` (alterado): `fetchOfferProducts(limit)` passa a devolver `ProductPage`. A resposta passa por `selectProductPage` (`:40-44`), como as outras listagens.

`src/components/menu/use-menu-home.ts` (alterado): a query de ofertas usa `select: page => ({ items: selectHomeOffers(page.data), hasMore: page.meta.has_more })`, e `offers` vira `HomeRail<HomeOffer> & { hasMore: boolean }`, montado com o `railStatus` do `home-rail.ts`. O `queryKey` muda (`['menu', 'offers', 'page']`, por exemplo), porque o formato do dado em cache mudou e uma aba aberta com o cache antigo não pode ler o formato novo.

### 5. Link em "Ofertas"

`src/components/menu/HomeOfferRail.tsx` (alterado): `+ hasMore: boolean` nas props. Com `hasMore`, `HomeSectionHeader` recebe `actionLabel={SEE_ALL_OFFERS_LABEL}` e `actionHref={OFFERS_SEARCH_HREF}`, com `const OFFERS_SEARCH_HREF = buildSearchHref({ ...emptySearchFilters, onlyOffers: true, sort: 'discount_desc' })` em módulo. O resultado esperado é `/search?sort=discount_desc&only_offers=1`, a mesma ordem da trilha (`fetchOfferProducts` manda `sort: 'discount_desc'`).

`src/components/menu/MenuHomeScreen.tsx`: o spread `{...home.offers}` já leva `hasMore`. Conferir só o tipo.

## Testes

Esta branch não tem suíte automatizada. O roteiro é manual e reprodutível.

**Estáticos:**

1. `npx next typegen && npx tsc --noEmit` sem erros.
2. `npx eslint src app scripts` sem erro novo em relação à base.
3. `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build`, com `/` prerenderizada.
4. `git diff --stat <base> -- src/theme src/components/ui` vazio.
5. `git grep -n "'Ver todos'\|'Ver todas'" -- src` só em `menu-copy.ts`.

**No navegador.** Mesmo ambiente da #130: API local na 8095 e `next dev` com `NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/`. Restaurante 6 para categoria grande, e restaurante 1 para ofertas (18 em produção; no banco local, conferir com `GET /products/v2?environment=board&only_offers=1&limit=8` que `meta.has_more` é `true`). Se o banco local não tiver oferta suficiente, registrar no relatório e testar o "sem link" no lugar.

6. Restaurante 6, 390 × 844: "Esfihas" (113 no banco de produção) mostra "Ver todos" à direita do título. Tocar abre `/menu?category=<id>`, e rolar até o fim chega a todos os produtos da categoria.
7. Uma categoria com até 10 produtos ativos não mostra o link (na produção da loja 6: "Sucos", com 8).
8. Restaurante 1: "Ofertas" mostra "Ver todas". Tocar abre `/search?sort=discount_desc&only_offers=1`, com "só promoções" ligado e a ordenação "maior desconto". "Mais pedidos" não tem link.
9. **Alvo de toque:** DevTools → box model do link (ou do `::before`): altura de 44px ou mais. O texto continua 12px / bold, na cor `brand.text`.
10. **Respiro:** com `getBoundingClientRect`, o topo do título → o topo da primeira linha de cards de uma trilha com link e de uma sem link é igual, e igual ao medido na base. Medir a 390 × 844, 820 × 1180 e 1180 × 820.
11. **Teclado:** Tab até o link a 1180 × 820: anel de foco inteiro visível, sem corte pelo gutter.
12. **Marca:** trocar para um restaurante de outra cor primária (ou forçar `primary_color` na resposta pelo DevTools → Overrides): o link acompanha.
13. Evidência: print do cabeçalho com e sem link no celular e no tablet, e vídeo curto do toque em "Ver todos" até a listagem.

## Critérios de aceitação

- [ ] A trilha de categoria com `meta.has_more: true` mostra "Ver todos", que leva a `/menu?category=<id>`. Sem `has_more`, não mostra.
- [ ] "Ofertas" com `meta.has_more: true` mostra "Ver todas", que leva a `/search?sort=discount_desc&only_offers=1`. Sem `has_more`, não mostra.
- [ ] "Mais pedidos" não tem link.
- [ ] O `hasMore` vem do `meta.has_more` da resposta, nunca de `items.length` nem do `products_count`.
- [ ] O link tem área de toque de 44px ou mais, texto em `homeSectionMetrics` com `brand.text` e anel de foco `focusRing` visível.
- [ ] O respiro entre o título e os cards e entre as trilhas é o mesmo de antes, nos três formatos.
- [ ] `git diff --stat <base> -- src/theme src/components/ui` vazio.
- [ ] `npx next typegen && npx tsc --noEmit` e `npx eslint src app scripts` sem erro novo.
- [ ] `npx next build` com as vars de restaurante, com `/` prerenderizada.

## Fora de escopo

- A trilha por categoria, a carga sob demanda e o `hasMore` do `useCategoryRail`: [#130](./130-menu-home-category-rails.md).
- Link em "Mais pedidos" (RN-08).
- Mudar o limite de "Ofertas" (8) ou o `sort` dela.
- Mudar a busca ou a listagem da categoria. Elas só recebem o link.
- Card "ver todos" no fim da trilha. O desenho tem o link no cabeçalho, e não um card.

## Branch

`task/131-menu-home-see-all-links`, base sugerida: `task/130-menu-home-category-rails` enquanto a #130 não mergear em `feat/indoor-v2`; depois, `feat/indoor-v2`.

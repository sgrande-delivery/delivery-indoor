# 02 — Home do cardápio: ver todos no fim das trilhas de categoria e de ofertas

**Issue:** [#131](https://github.com/sgrande-delivery/delivery-indoor/issues/131)
**Feature:** [Home do cardápio paginada: uma trilha por categoria, com ver todos](../spec.md) — issue #129
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** 01 ([#130](./130-menu-home-category-rails.md))
**Status:** shipped ([PR #138](https://github.com/sgrande-delivery/delivery-indoor/pull/138))

## Objetivo

Quando a resposta da trilha de categoria traz `meta.has_more: true`, a trilha termina com um item "Ver todos", depois do último card, e ele leva à listagem paginada da categoria. "Ofertas" ganha "Ver todas" pela mesma regra, e esse item leva à busca só com promoções, na ordem da trilha. Quem rola a trilha até o fim encontra ali a saída para o resto, e o cabeçalho fica só com o título.

## Contexto

### Mudança de decisão (2026-12-10)

A primeira execução desta task pôs o link no cabeçalho, à direita do título, portado do `HomeSectionHeader` do `delivery-client`. Ela foi validada no navegador. Antes do ship, o dev decidiu levar o "Ver todos" para o fim da trilha e tirar do cabeçalho: quem rola até o último card é quem quer ver mais, e o link lá em cima fica longe desse gesto. Esta task foi reescrita com a decisão nova. O que a primeira execução fez em serviço, hook e copy continua valendo (mudanças 2 e 4), e o trabalho dela está na worktree, ainda sem commit.

### Estado atual

- `src/components/menu/HomeSectionHeader.tsx` — a primeira execução acrescentou `actionLabel`/`actionHref`, `Action = styled(Link)` com `::before` de 44px e `zIndex: 1`, e `aria-describedby`. **Tudo isso sai**: o arquivo volta a ser o da `task/130-menu-home-category-rails` (`id`, `title`, `compact`).
- `src/components/menu/MenuSection.tsx` — no estado de conteúdo, `HomeSectionHeader` + `MenuRail` de `MenuProductCard`, com `rail.hasMore` do `useCategoryRail`. Hoje passa o link ao cabeçalho quando `rail.hasMore`.
- `src/components/menu/HomeOfferRail.tsx` — a prop `hasMore` e `OFFERS_SEARCH_HREF` (`buildSearchHref({ ...emptySearchFilters, onlyOffers: true, sort: 'discount_desc' })`) já existem. O link vai hoje ao cabeçalho `compact`.
- `src/services/menu.ts` e `src/components/menu/use-menu-home.ts` — `fetchOfferProducts` devolve `ProductPage`, e `offers` tem `hasMore` vindo do `meta.has_more` (`queryKey` `['menu', 'offers', 'page']`). Ficam.
- `src/components/menu/menu-copy.ts` — `SEE_ALL_LABEL = 'Ver todos'` e `SEE_ALL_OFFERS_LABEL = 'Ver todas'`. Ficam.
- `src/components/menu/MenuRail.tsx` — `display: flex`, `gap: menuRailMetrics.gap`, `overflowX: auto` e nenhum `alignItems`. Os itens esticam até a altura do mais alto.
- `src/components/ui/ProductCard.tsx:62-81` — `surface.card`, `productCardMetrics.shadow` e `productCardMetrics.radius`. O foco tem `outlineOffset: -focusRing.offset`, por dentro, porque a trilha rola e recorta.
- `src/routes/app-routes.ts:10-12` — `categoryRouteHref(categoryId)`, o único lugar que monta `/menu?category=<id>`.

### Anatomia do item

Não há artboard para ele, e o `delivery-client` não tem equivalente: lá o `/cardapio` desenha a categoria inteira na trilha e não existe fim de trilha. A anatomia sai do DS, sem token novo:

- **Caixa:** `Link` do `next/link`, `display: flex` em coluna, centralizado, `gap: spacingScale.xs`, `paddingInline: spacingScale.sm`. Largura fixa de 120px, numa constante local nomeada, com `flexShrink: 0`. A altura é a da trilha: o item estica pelo `MenuRail`, e não recebe altura própria.
- **Superfície:** a do card, com `surface.card`, `productCardMetrics.shadow` e raio `productCardMetrics.radius`. O item se lê como mais um card da trilha.
- **Ícone:** `Icon` `arrow_forward`, que está no subset de `src/components/ui/icon-names.ts`, com `aria-hidden`. Fica num círculo de `controlSizes.md.height` (44), `radii.pill`, fundo `brand.soft` e cor `brand.onSoft`.
- **Texto:** o rótulo (`SEE_ALL_LABEL` ou `SEE_ALL_OFFERS_LABEL`) com `homeSectionMetrics`: 12 / bold / 1,2, o token que o tema guarda para o "ver todos". `fontFamilies.text`, cor `brand.text`, sem sublinhado.
- **Foco:** `&:focus-visible` com `outline: ${focusRing.width}px solid` em `surface.ink` e `outlineOffset: -focusRing.offset`, como no `ProductCard`.
- **Nome acessível:** o texto visível, mais um `aria-describedby` com o id do título da seção. O leitor de tela anuncia "Ver todos" seguido da categoria.

### Requisitos cobertos

RF-06, RF-07 e as RN-02, RN-04, RN-08, RN-10, RN-11 e RN-12 da [spec](../spec.md). A referência de design está na spec. Token vem do tema em código.

### Decisões (das pendentes da spec, com o default adotado)

- **Item só com `has_more`** (decisão 4). A chip da categoria continua levando à listagem de qualquer jeito.
- **Copy:** "Ver todos" nas categorias e "Ver todas" em "Ofertas" (decisão 5), em `menu-copy.ts`.
- **"Mais pedidos" sem item** (RN-08).
- **Cabeçalho só com o título.** Decisão do dev em 2026-12-10.

### Armadilhas

- **`has_more` da mesma resposta, nunca conta local** (RN-02). Não comparar `items.length` com o limite, porque o `select` tira os desativados. Não usar o `products_count` da categoria.
- **O `select` de ofertas descarta itens** (`home-offers.ts:22-38`). O `hasMore` vem do `meta`, e não do tamanho da lista filtrada.
- **O item é o último filho do `MenuRail`**, depois dos cards, e não um irmão dele. Fora da trilha, ele não rola junto. Ele não aparece no skeleton nem no erro.
- **Foco por dentro.** O `overflowX: auto` do `MenuRail` recorta também o eixo de bloco, e um anel com offset positivo some nas bordas.
- **Cor da marca em runtime** (RN-11). Os `brand.*` saem de `theme.vars`, nunca de hex. Testar com outra cor primária.
- **Nada em `src/theme/` nem em `src/components/ui/`** (DS vendorado). O item mora em `src/components/menu/`.

## Mudanças

### 1. O cabeçalho volta a ser só título

`src/components/menu/HomeSectionHeader.tsx` (revertido): volta ao conteúdo da `task/130-menu-home-category-rails`. Nenhum consumidor passa mais `actionLabel`/`actionHref`.

### 2. Copy

`src/components/menu/menu-copy.ts`: `SEE_ALL_LABEL` e `SEE_ALL_OFFERS_LABEL`, já feitos. Ficam.

### 3. Item do fim da trilha

`src/components/menu/RailSeeAllLink.tsx` (novo): props `{ href: string; label: string; describedBy: string }`, com a anatomia da seção "Anatomia do item".

### 4. `has_more` das ofertas

`src/services/menu.ts` e `src/components/menu/use-menu-home.ts`: já feito na primeira execução. Fica.

### 5. Item na trilha de categoria

`src/components/menu/MenuSection.tsx` (alterado): no estado de conteúdo, o `HomeSectionHeader` vai sem link. Dentro do `MenuRail`, depois dos cards, entra `rail.hasMore && <RailSeeAllLink href={categoryRouteHref(category.id)} label={SEE_ALL_LABEL} describedBy={titleId} />`. Os estados de erro e de skeleton ficam sem item.

### 6. Item em "Ofertas"

`src/components/menu/HomeOfferRail.tsx` (alterado): o mesmo padrão, com `OFFERS_SEARCH_HREF` e `SEE_ALL_OFFERS_LABEL`. O cabeçalho `compact` vai sem link.

## Testes

Esta branch não tem suíte automatizada. O roteiro é manual e reprodutível.

**Estáticos:**

1. `npx next typegen && npx tsc --noEmit` sem erros.
2. `npx eslint src app scripts` sem erro novo em relação à base.
3. `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build`, com `/` prerenderizada.
4. `git diff --stat task/130-menu-home-category-rails -- src/theme src/components/ui` vazio.
5. `git grep -n "'Ver todos'\|'Ver todas'" -- src` só em `menu-copy.ts`.
6. `git diff task/130-menu-home-category-rails -- src/components/menu/HomeSectionHeader.tsx` vazio.

**No navegador.** `next dev` contra a API de produção, só leitura: sem `session` nem carrinho, só "Ver o cardápio", rolagem e navegação. A API local leva cerca de 4 s por chamada pelo Chromium (aprendizado da #130). Use a loja 1 para "Pasteis" (18) e "Ofertas" (18), e a loja 6 para categoria grande. Faça nos formatos 390 × 844, 820 × 1180 e 1180 × 820.

7. Na loja 1, rolar "Pasteis" na horizontal até o fim mostra o item "Ver todos" depois do 10º card. Tocar nele abre `/menu?category=4`, com 18 itens. O cabeçalho de "Pasteis" não tem link.
8. "Lanches" (5) e as outras trilhas sem `has_more` terminam no último card, sem item.
9. "Ofertas" termina com "Ver todas". O item abre `/search?sort=discount_desc&only_offers=1`, com "Só promoções" e "Maior desconto". "Mais pedidos" não tem item.
10. **Medidas:** o item tem 120px de largura e a altura do card mais alto da trilha, e o círculo tem 44px. O cabeçalho tem 50px (46px no compacto), e o título → trilha mede 34px, os mesmos valores da `task/130`.
11. **Teclado:** o Tab chega ao item depois do último card. O anel aparece inteiro, por dentro do item, inclusive a 1180 × 820.
12. **Marca:** com a `primary_color` trocada pelo DevTools → Overrides, o círculo e o texto acompanham a cor.
13. **Escuro:** com `prefers-color-scheme: dark` emulado, o item continua legível na superfície do card escuro.
14. **Evidência:** vídeo no celular rolando "Pasteis" até o fim e tocando no item, e print do fim da trilha no tablet.

## Critérios de aceitação

- [ ] A trilha de categoria com `meta.has_more: true` termina com "Ver todos", que leva a `/menu?category=<id>`. Sem `has_more`, não há item.
- [ ] A trilha de "Ofertas" com `meta.has_more: true` termina com "Ver todas", que leva a `/search?sort=discount_desc&only_offers=1`. Sem `has_more`, não há item.
- [ ] Nenhum cabeçalho de trilha tem link, e "Mais pedidos" não tem item.
- [ ] O `hasMore` vem do `meta.has_more` da resposta, nunca de `items.length` nem do `products_count`.
- [ ] O item tem 44px ou mais nos dois eixos, a superfície do card, o texto em `brand.text` e o anel `focusRing` visível por dentro.
- [ ] O respiro entre o título e os cards, e entre as trilhas, é o mesmo da `task/130`, nos três formatos.
- [ ] `git diff --stat task/130-menu-home-category-rails -- src/theme src/components/ui` vazio.
- [ ] `npx next typegen && npx tsc --noEmit` e `npx eslint src app scripts` sem erro novo.
- [ ] `npx next build` com as vars de restaurante, com `/` prerenderizada.

## Fora de escopo

- A trilha por categoria, a carga sob demanda e o `hasMore` do `useCategoryRail`: [#130](./130-menu-home-category-rails.md).
- O link no cabeçalho, substituído pelo item do fim da trilha (decisão do dev, 2026-12-10).
- Carregar mais cards ao chegar no fim da trilha (RN-03). O item leva à lista; ele não pagina a trilha.
- Contagem no item ("Ver todos os 18"). O `meta.total` existe, mas isso não foi pedido.
- Item em "Mais pedidos" (RN-08). Também ficam de fora mudar o limite ou o `sort` de "Ofertas", e mudar a busca ou a listagem da categoria.
- Levar o item para o `delivery-client`.

## Branch

`task/131-menu-home-see-all-links`, cortada de `task/130-menu-home-category-rails` (`18ea4b1`, PR #134 ainda aberto) em 2026-12-10. O PR vai contra `task/130-menu-home-category-rails`; quando o #134 mergear, rebasear em `feat/indoor-v2`.

## Implementação

**Concluída em:** 2026-12-10

### Camadas tocadas

- Serviço: `src/services/menu.ts` (`fetchOfferProducts` devolve `ProductPage`).
- Hook: `src/components/menu/use-menu-home.ts` (ofertas com `hasMore`, queryKey `['menu','offers','page']`).
- Copy: `src/components/menu/menu-copy.ts`.
- Componentes: `RailSeeAllLink.tsx` (novo), `MenuSection.tsx`, `HomeOfferRail.tsx`. `HomeSectionHeader.tsx` voltou idêntico à `task/130`.

### Contratos consumidos

- `meta.has_more` da listagem paginada de produtos (ofertas e categoria). Nenhum contrato novo.

### Decisões que tomei por conta própria

- `Root` com `boxSizing: 'border-box'` e `textAlign: 'center'` no rótulo, para o texto não estourar os 120px nem alinhar à esquerda se quebrar linha.
- O `Icon` do DS já é `aria-hidden` por dentro; não passei a prop de novo.
- Tamanho do ícone: o padrão do `Icon` (24), sem token específico. O review trocou por `controlSizes.md.iconSize` (20), em "Correções aplicadas em review".

### Como testar

1. `yarn dev` contra a API de produção (só leitura), loja 1.
2. Rolar "Pasteis" até o fim: item "Ver todos" depois do 10º card, levando a `/menu?category=4`.
3. "Ofertas" termina com "Ver todas", levando a `/search?sort=discount_desc&only_offers=1`.
4. Trilhas sem `has_more` e "Mais pedidos" terminam sem item. Cabeçalhos sem link.
5. Roteiro completo na seção "Testes".

### Verificado no navegador

`next dev` contra a API de produção, loja 1, só leitura: sem `session` nem carrinho, só "Ver o cardápio", rolagem e navegação. Chromium com Playwright, a 390 × 844, 820 × 1180 e 1180 × 820.

| Verificação | Resultado |
|---|---|
| Item só com `has_more` | "Ofertas" (`has_more: true`), "Pasteis", "Refrigerantes" e "Esfihas" terminam com o item. "Lanches" (5), "Pizzas", "Açaí", "Sucos", "Espetinhos", "Cervejas", "Porções", "Chopp" e "Mais pedidos" terminam no último card |
| Cabeçalho | nenhum link em nenhuma trilha. A altura é 50px (46px no compacto) e o título → trilha mede 34px, os mesmos valores da `task/130` |
| Medidas | 120 × 230 nas categorias e 120 × 172 em "Ofertas": a altura é a do card mais alto. O círculo tem 44 × 44, o ícone 20 × 20, e a distância até o último card é de 14px (`menuRailMetrics.gap`) |
| Fim da rolagem | com a trilha no fim, o item fica inteiro dentro dela, com a margem da trilha à direita (18, 22 e 24px nos três formatos), e o `elementFromPoint` no centro cai no item |
| Destino | "Ver todos" em "Pasteis" abre `/menu?category=4` (PASTEIS). "Ver todas" abre `/search?sort=discount_desc&only_offers=1`, com "Maior desconto", "Só promoções" e 18 resultados |
| Cor | o texto vem em `brand.text` (`rgb(175, 22, 0)` na loja 1) e o círculo em `brand.soft`. Com a `primary_color` trocada para azul, os dois acompanham. No escuro, o texto fica em `rgb(255, 111, 63)` sobre o card escuro |
| Toque e hover | o fundo vai de `surface.card` para `surface.field` no `:hover` (só com `hover: hover`) e no `:active` |
| Teclado | o Tab chega ao item logo depois do último card. O anel aparece por dentro e inteiro (`solid 2px`, `surface.ink`, offset −2px), inclusive a 1180 × 820 |
| Leitor de tela | árvore do Chromium: link "Ver todos", descrito por "Pasteis". A ligadura do ícone fica fora do nome |

O console mostra só o socket recusado (`localhost:3030` do `.env.development`, que não está de pé) e o aviso de `NEXT_PUBLIC_APP_ID`. São do ambiente, não desta task.

Estáticos com a árvore limpa: `rm -rf .next && npx next typegen && npx tsc --noEmit`, `npx eslint src app scripts` e `prettier --check` limpos. `NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-… npx next build` passou, com `/` prerenderizada. O `git diff --stat task/130-menu-home-category-rails -- src/theme src/components/ui` e o diff do `HomeSectionHeader.tsx` contra a `task/130` estão vazios. Evidência fora do repo: `131-ver-todos-fim-da-trilha-celular.mp4` e prints do fim da trilha a 820 e a 1180.

### O que NÃO foi verificado

- O item numa loja acima de 200 produtos. O `has_more` da trilha é o mesmo da #130, já medido na loja 6, mas a navegação foi feita só na loja 1.
- Leitor de tela de verdade (TalkBack, VoiceOver). Foi conferida só a árvore de acessibilidade do Chromium.
- Toque num aparelho de verdade. O `:active` foi medido com mouse no Chromium.

### Correções aplicadas em review

- `src/components/menu/RailSeeAllLink.tsx:70` — o ícone passou do padrão do `Icon` (24) para `controlSizes.md.iconSize` (20). O círculo já usa `controlSizes.md.height`, e o DS casa os dois: o `IconButton` circular de 44 (`iconButtonSizes.md`) é `controlSizes.md.height` com `controlSizes.md.iconSize`. Com 24, este seria o único círculo de 44 do app com outra proporção de ícone. Conferido no navegador: o ícone tem 20 × 20.
- Depois do review: `src/components/menu/RailSeeAllLink.tsx` ganhou hover em `surface.field` sob `HOVER_MEDIA_QUERY`, como o `SearchCategoryCard`, e `:active` com o mesmo fundo. Os cards vizinhos respondem ao toque pelo ripple, e o item ficava parado até a rota trocar. Resolve o terceiro follow-up do review.
- Depois do review: o `plan.md` ficou sem o desenho antigo nos dois pontos que o review apontou (a linha do `HomeOfferRail` e a ordem de execução da 02). Resolve o primeiro follow-up.

## Follow-ups identificados em review

- **Baixa: nome acessível com a categoria.** Hoje o nome é "Ver todos" e a categoria vai por `aria-describedby`. Isso atende a 2.4.4 (nível A), porque o `h2` da seção precede o link (H80) e a descrição chega no foco. Mas a lista de links do leitor de tela (rotor do VoiceOver, lista de elementos do NVDA) mostra só o nome, e aparecem dez "Ver todos" iguais. No VoiceOver do iPad, a descrição sai como dica, que o usuário pode desligar. Uma alternativa é `aria-labelledby="<id do rótulo> <id do título>"`, com o nome "Ver todos Pasteis". O rótulo visível fica no começo do nome, então a 2.5.3 continua atendida. Isso muda a anatomia escrita na task, e a decisão é do dev.
- **Baixa, achado no navegador: o skeleton da trilha não preenche o tablet.** O `HomeRailSkeleton` (#41) desenha 3 cards fixos (`CARD_PLACEHOLDERS = [0, 1, 2]`), e a 1180 × 820 a trilha carregada ocupa 6 na largura. Com a #130, ele aparece em toda trilha de categoria. Em rede lenta (gravado com 1,5 s por trilha, `130-home-trilhas-tablet-rede-lenta.mp4`), a metade direita fica vazia até a trilha chegar. Ele não muda a altura nem empurra nada. Na rede normal, o pedido sai 240 px antes da seção aparecer (`LOAD_MORE_ROOT_MARGIN`) e responde em 0,13–0,36 s, então o skeleton nem chega à tela.

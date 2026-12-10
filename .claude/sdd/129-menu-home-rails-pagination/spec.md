# Spec — Home do cardápio paginada: uma trilha por categoria, com ver todos

**Status:** rascunho
**Criada em:** 2026-12-10
**Escopo:** front-end
**Issue:** [#129](https://github.com/sgrande-delivery/delivery-indoor/issues/129)

## Contexto

A pergunta que abriu esta frente veio da `mesa-v2.sgrande.delivery`: *"veja se as listas na página inicial estão sendo paginadas"*. **Não estão.** A home da v2 (task [#41](../21-indoor-menu-v2/tasks/41-menu-home-rails.md) da feature [#21](../21-indoor-menu-v2/spec.md)) faz uma requisição só, `GET /products/v2?environment=board&limit=200` (`src/services/menu.ts:7-8,19-25`), agrupa o resultado por categoria no cliente (`src/components/menu/menu-sections.ts:41-64`) e nunca lê `meta.has_more`. Duzentos é o teto da rota (`SearchProductsRequest`: `limit` entre 1 e 200). A #41 registrou isso como armadilha conhecida ("loja com mais de 200 produtos de mesa tem trilhas incompletas na home… não se pagina a home"), na época em que a listagem da categoria ainda não existia.

**Medido em produção em 2026-12-10**, com as mesmas chamadas que a home faz:

| Loja | Produtos de mesa (`meta.total`) | Trilhas incompletas | Categorias com chip e sem trilha | Exemplo |
|---|---|---|---|---|
| 1 (a da `mesa-v2`) | 80 | 0 | 0 | cabe nos 200 |
| 2 | 236 | 4 de 12 | 2 ("Pizzas", "Combos de Salgadinhos") | "Diversos": 5 de 26 |
| 6 | 381 | 7 de 10 | 2 ("Pizzas", "Esfihas Combos") | "Esfihas": 13 de 113 |
| 107 | 350 | 13 de 15 | 1 ("PIZZAS") | "SORVETES": 19 de 55 |

O corte é silencioso. A ordem padrão da rota é `newest`, então somem os produtos **mais antigos** do catálogo, que costumam ser os de sempre. A chip da categoria aparece (ela vem de `/categories/v2`, com `products_count` correto), mas a trilha não. E o problema oposto também existe: em loja com menos de 200 produtos, a trilha de uma categoria grande desenha a categoria inteira na horizontal. Na loja 6, "Bebidas" já passa de 60 cards.

Não há lacuna de contrato. `GET /products/v2` aceita `category_id`, `limit`, `page` e `environment` na lista fechada e calcula `has_more` no presenter (`delivery-api` `origin/master` @ `3203b0423`: `SearchProductsRequest.php:15-26,44-50`, `SearchProductsPresenter.php:88`). Medido na loja 6: a chamada por categoria com `limit=10` responde entre 0,13 e 0,36 s, e o `meta.total` dela bate com o `products_count` da categoria nas dez categorias visíveis. A listagem completa da categoria já existe e pagina (`/menu?category=<id>`, `useInfiniteQuery` com `meta.has_more`, `src/components/category/use-category-products.ts:44-51`), e a busca também.

## Objetivo

Toda categoria visível da mesa passa a ter trilha na home, qualquer que seja o tamanho do catálogo. Cada trilha é uma amostra de tamanho fixo, pedida ao servidor quando chega perto da tela, e o fim dela leva à lista completa quando o servidor diz que há mais. "Ofertas" ganha a mesma saída. A home deixa de baixar o catálogo de uma vez e deixa de perder produto em silêncio.

## Requisitos funcionais

- **RF-01** — A home desenha uma trilha para **cada categoria visível**, na ordem da trilha de chips: as categorias com `activated && products_count > 0`, por `relevance` decrescente (`selectVisibleCategories`, `src/hooks/use-menu-categories.ts`). Nenhuma categoria visível fica sem trilha por causa do tamanho do catálogo.
- **RF-02** — Cada trilha de categoria pede a primeira página da própria categoria: `GET /products/v2?environment=board&category_id=<id>&limit=<N>`. A trilha não pagina e não tem rolagem infinita: ela é amostra, e a lista completa é a da RF-06.
- **RF-03** — A trilha só faz a requisição quando entra na margem de antecipação do **scroller que rola de fato**: a região do `MenuScreenLayout` no tablet e o scroller do shell no celular. Na abertura saem só as trilhas que estão na tela ou perto dela. Cada trilha pede **uma vez** por ciclo do cache e não volta a pedir só porque saiu da tela e voltou.
- **RF-04** — Antes de a trilha responder, ela aparece como `HomeRailSkeleton`: barra no lugar do título e cards em skeleton na medida do card `md`. É a regra que o componente já declara (`HomeRailSkeleton.tsx:20-22`): escrever o nome antes de saber se a trilha tem item seria prometer uma seção que pode sumir. A altura reservada é a da trilha carregada, então a página não pula quando o dado chega.
- **RF-05** — Se a trilha de uma categoria falha, só ela vira o erro de seção ("Não foi possível carregar esta seção." com "Tentar de novo", `HomeRailError`). **O cabeçalho com o nome da categoria aparece acima do erro.** "Ofertas" e "Mais pedidos" não fazem isso, mas lá são duas trilhas, e aqui podem ser dez erros empilhados sem dizer de quem. "Tentar de novo" refaz só aquela requisição, e o resto da home continua de pé. Se a trilha responde vazia (todos os produtos desativados), ela some, cabeçalho incluído.
- **RF-06** — Quando a resposta da trilha de categoria traz `meta.has_more: true`, a trilha termina com o item **"Ver todos"**, depois do último card. O cliente o encontra ao chegar ao fim da rolagem horizontal. O item leva a `/menu?category=<id>` (`categoryRouteHref`), a listagem paginada que já existe. Sem `has_more`, o item não aparece. O cabeçalho da trilha fica só com o título (decisão do dev em 2026-12-10, depois de uma primeira execução da #131 com o link no cabeçalho).
- **RF-07** — A trilha de "Ofertas" termina com o item **"Ver todas"** quando a resposta de ofertas traz `meta.has_more: true`. O item leva à busca só com promoções, na mesma ordem da trilha: `buildSearchHref({ ...emptySearchFilters, onlyOffers: true, sort: 'discount_desc' })` → `/search?sort=discount_desc&only_offers=1` (`src/helpers/search-params.ts`). "Mais pedidos" não ganha o item (ver RN-08).
- **RF-08** — Quem decide a tela é a query de categorias: carregando é o `MenuSkeleton`, falha é o `RouteErrorState` com código, e nenhuma categoria visível é o `EmptyState` "Nenhum produto para mostrar". Antes, quem decidia era a listagem de 200, que sai.
- **RF-09** — A chamada única sai. Nenhuma requisição da home leva `limit=200`, e a home não monta trilha agrupando no cliente uma listagem geral.
- **RF-10** — No tablet (1180 × 820 e 820 × 1180), a home continua sendo trilhas (decisão 7 da [#45](../21-indoor-menu-v2/tasks/45-tablet-menu-grid.md)). A trilha de categorias fica fixa, só a região rola, e as trilhas carregam conforme a **região** rola.

## Regras de negócio

- **RN-01 — `environment=board` em toda chamada de catálogo, injetado pelo serviço.** A chamada por categoria passa por `boardCatalogParams` (`src/services/catalog-environment.ts`) como as outras. A api assume `delivery` quando o parâmetro falta, e a omissão não dá erro: dá **cardápio errado**. Já aconteceu duas vezes neste repo (RN-01 da #21).
- **RN-02 — Quem diz se há mais é o servidor, pela mesma resposta.** O "Ver todos" lê o `meta.has_more` da resposta da trilha. Não se calcula `total > limit`, e não se usa o `products_count` da categoria, que vem de outra requisição e pode estar defasado em relação à listagem. É o envelope da v2, `{ data, meta: { total, per_page, current_page, last_page, has_more } }`, e o mesmo cursor que a listagem da categoria e a busca já usam.
- **RN-03 — A home é vitrine, não catálogo.** Uma trilha horizontal com 113 cards ninguém percorre, e baixar 381 produtos para desenhar a primeira tela é custo pago por quem só queria uma bebida. Por isso a trilha tem teto fixo, e o caminho para o resto é explícito ("Ver todos", ou a chip). É essa regra que faz o teto de 200 deixar de importar: a home nunca mais pede o catálogo inteiro.
- **RN-04 — A trilha é o começo da lista que o "Ver todos" abre.** A chamada da trilha usa os mesmos filtros e a mesma ordem da listagem da categoria (`category_id`, sem `sort`, então vale o `newest` da rota, como em `fetchCategoryPage`, `src/services/menu.ts:46-53`). Se as duas ordens divergissem, o cliente tocaria em "Ver todos" e veria outros produtos primeiro.
- **RN-05 — A home passa a ser guiada por `/categories/v2`, e a seção órfã sai.** Hoje o `createMenuSections` põe no fim, sem chip, o produto cuja categoria `/categories/v2` não devolve, e a #41 registrou "não limpe isso". Com uma requisição por categoria, esse grupo deixa de existir. Isso é seguro porque as duas fontes falam o mesmo ambiente desde a delivery-api#1625/#1626, e a medição de 2026-12-10 confirma: nas lojas 1, 2, 6 e 107, a soma do `products_count` das categorias visíveis é **igual** ao `meta.total` da listagem (80, 236, 381 e 350). Produto sem categoria visível continua alcançável pela busca. Se uma divergência aparecer, o lugar de corrigir é a api, não uma seção-lixo na home.
- **RN-06 — Uma loja com 15 categorias não dispara 15 requisições na abertura.** A carga sob demanda (RF-03) é o que mantém a primeira tela barata. O observador tem de usar como `root` o scroller que rola de fato. Com `root: null`, o `IntersectionObserver` recorta o alvo pelos ancestrais roláveis antes de aplicar a margem, e a antecipação deixa de existir. O aprendizado está em `src/hooks/use-load-more.ts:13-17`. Hoje o `MenuHomeScreen` **não** passa `regionRef` ao `MenuScreenLayout` (`MenuHomeScreen.tsx:73`), e no tablet um observador preso ao scroller do shell nunca dispararia.
- **RN-07 — Erro nunca vira vazio, e uma trilha não derruba as outras.** Trilha que falhou mostra erro com retry no lugar dela. Trilha vazia com sucesso some. As duas coisas nunca se confundem: esconder a trilha que falhou diria ao cliente que a categoria não tem nada. Vale o mesmo contrato do `HomeRail` (`use-menu-home.ts:19-47`): `isError` só conta quando não há dado.
- **RN-08 — "Mais pedidos" não tem destino.** `GET /products/v2/most-ordered` é rota própria, com janela de 30 dias e `limit`, e não pagina. O `sort=best_selling` da busca mede outra coisa, e apontar para ele seria um link que promete "os mais pedidos" e entrega outra lista. O `HomeSectionHeader` do `delivery-client` registra a mesma regra: o "ver todos" só aparece quando existe destino.
- **RN-09 — `activated: false` não entra (RN-09 da #21).** A trilha filtra o produto desativado, como a listagem da categoria (`flattenUniqueProducts`). Se o filtro esvaziar a trilha, ela some (RF-05).
- **RN-10 — Nenhum alvo de toque abaixo de 44px.** O item "Ver todos" do fim da trilha tem a altura da trilha e largura fixa bem acima de 44px, e o texto de 12px (`homeSectionMetrics.linkFontSize`, `src/theme/component-tokens.ts:1219-1224`) fica dentro dele. O tablet é compartilhado e manuseado na mesa.
- **RN-11 — A cor do link é a da marca, em runtime.** "Ver todos" usa `theme.vars.palette.brand.text`, que sai de `restaurant.primary_color` (ou do app de mesa, pela [#112](../112-indoor-app-branding/spec.md)). A laranja de referência nunca aparece no código.
- **RN-12 — A frente é da `feat/indoor-v2`.** MUI 9 + Emotion, `styled()`, React Query. Nada daqui vai para a `master`. Nenhum arquivo de `src/theme/` nem de `src/components/ui/` muda: o DS é vendorado do `delivery-client`, e o token do texto (`homeSectionMetrics`) já está no tema. O item do fim da trilha é tela da mesa e mora em `src/components/menu/`.
- **RN-13 — A home não depende de mesa.** Sem `session`, ela abre em `browsing` ("Ver o cardápio", `src/providers/board-session/browsable-routes.ts`). Nada desta frente lê a movimentação, e não há login nem identidade a considerar.

## Referência de design

O "Ver todos" fica **no fim da trilha**, como item depois do último card. Foi decisão do dev em 2026-12-10, no lugar do link no cabeçalho do canvas do cliente ([Brasa Punch](https://claude.ai/code/artifact/00f39abb-79e7-4225-ab1a-18a339df7e41), artboard `Brasa Punch - Catalogo`), que a primeira execução da #131 tinha portado do `HomeSectionHeader` do `delivery-client`. Quem rola a trilha até o último card é quem quer ver mais, e o link no cabeçalho ficava longe desse gesto.

Não há artboard para o item, e o `delivery-client` não tem equivalente: lá o `/cardapio` desenha a categoria inteira na trilha. A anatomia sai do DS, sem token novo. A superfície e a sombra são as do `ProductCard` (`surface.card`, `productCardMetrics.shadow`, `productCardMetrics.radius`). O ícone `arrow_forward` fica num círculo de `controlSizes.md.height` em `brand.soft` / `brand.onSoft`. O texto usa `homeSectionMetrics` em `brand.text`, e o foco é `focusRing` por dentro. O detalhe está na task #131.

A home da mesa não tem artboard próprio de celular (decisão 8 da #41), e o tablet segue a decisão 7 da #45. Os estados não mudam de forma: skeleton da trilha (`HomeRailSkeleton`), erro de seção (`HomeRailError`), erro de rota (`RouteErrorState`) e vazio (`EmptyState`) são os que a #41 já entregou.

O protótipo é fonte de layout, hierarquia e copy. Token vem de `design-system/tokens.json` e do tema em código (skill `modelo-de-design`). A copy **"Ver todos"** é a do cliente. **"Ver todas"** em "Ofertas" é derivada (concordância com "ofertas") e precisa ser conferida no review.

## Fora do escopo

- **"Ver todos" em "Mais pedidos"** — sem destino com a mesma métrica (RN-08).
- **Paginar dentro da trilha** (rolagem infinita horizontal): a trilha é amostra (RN-03).
- **Mudar a listagem da categoria ou a busca** — já paginam (`useInfiniteQuery` + `meta.has_more`). Esta frente só aponta para elas.
- **Mudar o teto de "Ofertas" (8) ou de "Mais pedidos" (10)** — os valores ficam. "Ofertas" só ganha destino.
- **A home da `master` (v1)** — esta frente é da v2, e a v1 não foi medida aqui.
- **Ícone por categoria e placeholder por categoria** — pendência de produto e contrato registrada nas decisões 3 e 5 da #41.
- **Qualquer mudança na `delivery-api`** — o contrato de `/products/v2` já atende.

## Critérios de aceitação

- [ ] Na loja 6 (381 produtos de mesa), a home tem uma trilha para cada uma das 10 categorias visíveis, **inclusive "Pizzas" e "Esfihas Combos"**, que hoje têm chip e não têm trilha.
- [ ] "Esfihas" mostra N cards e "Ver todos". Tocar no link abre `/menu?category=<id>`, e rolar até o fim chega aos 113 produtos.
- [ ] Categoria com até N produtos (na loja 6, "Sucos", com 8) mostra todos eles e **não** mostra "Ver todos".
- [ ] Nenhuma requisição da home leva `limit=200`, e todas as chamadas de catálogo levam `environment=board`.
- [ ] Na abertura a 390 × 844, saem só as trilhas que estão na tela ou na margem de antecipação. Rolar até o fim pede cada trilha **uma vez**, e rolar de volta não pede de novo.
- [ ] A 1180 × 820 e a 820 × 1180, as trilhas carregam conforme a **região** rola. A trilha de categorias fica fixa, e nem o documento nem o `<main>` do shell rolam.
- [ ] Bloquear a requisição de uma trilha no DevTools faz só ela mostrar o erro de seção, com o cabeçalho. "Tentar de novo" refaz só ela, e o resto da home continua de pé.
- [ ] Bloquear `/categories/v2` mostra o `RouteErrorState` com código. Loja sem categoria visível mostra o `EmptyState` "Nenhum produto para mostrar".
- [ ] Na loja 1 (18 ofertas), "Ofertas" mostra 8 cards e "Ver todas", que leva a `/search?sort=discount_desc&only_offers=1`. Loja com até 8 ofertas não mostra o link.
- [ ] O item "Ver todos" do fim da trilha tem 44px ou mais nos dois eixos, texto em `brand.text` do restaurante e anel de foco visível no teclado.
- [ ] `git diff --stat <base> -- src/theme src/components/ui` vazio. `npx next typegen && npx tsc --noEmit`, `npx eslint src app scripts` e o build com as vars de restaurante passam, com `/` prerenderizada.

## Decisões pendentes

| # | Tema | Recomendação default |
|---|------|----------------------|
| 1 | Tamanho da trilha de categoria (`N`) | **10**: o mesmo teto de "Mais pedidos" (`MOST_ORDERED_LIMIT`). Com o card `md` de 180, ainda sustenta a rolagem horizontal sem virar catálogo. Fica numa constante só (`CATEGORY_RAIL_LIMIT`), em `src/services/menu.ts` |
| 2 | Margem de antecipação do observador | **Reusar o `useLoadMore`** (`src/hooks/use-load-more.ts`) com os 240px dele, passando o `scrollerRef` da tela. Um padrão de observador só no repo, que já resolve a raiz do tablet. Se o skeleton aparecer demais no roteiro em navegador, abrir a margem como parâmetro opcional do hook, sem duplicá-lo |
| 3 | Compartilhar cache com a listagem da categoria | **Não.** Chave própria `['menu', 'category-rail', id]`, dentro do prefixo `['menu']`. A página 1 da trilha (`limit=10`) não é a página 1 da listagem (`limit=24`), e enfiar uma no `useInfiniteQuery` da outra faria a listagem começar com 10 e pedir a página 2 errada |
| 4 | "Ver todos" quando a trilha já mostra tudo | **Só com `has_more`.** Um link que abre a mesma lista que a trilha já mostrou promete mais e entrega o mesmo. A chip da categoria continua levando à listagem de qualquer jeito |
| 5 | Copy de "Ofertas" | **"Ver todas"**, por concordância. O canvas do cliente só tem "ver todos". Confirmar no review |

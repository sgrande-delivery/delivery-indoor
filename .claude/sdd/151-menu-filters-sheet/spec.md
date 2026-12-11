# Spec — Filtros do cardápio num botão só, na categoria e na busca

**Status:** entregue
**Criada em:** 2026-12-11
**Escopo:** front-end
**Issue:** [#151](https://github.com/sgrande-delivery/delivery-indoor/issues/151)

> Executada na `feat/indoor-v2`. Mexe na busca que a [#21](../21-indoor-menu-v2/spec.md) entregou na #44 e a [#80](../80-menu-search-screen/spec.md) tornou tela única, no seletor de ingrediente da #67 e na tela de categoria da #21. O que aquelas specs decidiram continua valendo onde esta não disser o contrário.

## Contexto

**A busca tem filtro demais à vista.** Com a busca ativa, a trilha de baixo do campo (`SearchControlsRail`) junta cinco tipos de controle, cada um aplicando de um jeito:
- a ordenação, uma chip que abre uma lista de seis opções;
- a chip "Só promoções";
- as chips dos ingredientes aplicados;
- o "+ ingrediente", que abre o seletor com/sem da #67;
- as categorias da faceta.

Num celular de 400px a trilha passa da borda, e a maior parte dela fica escondida na rolagem horizontal (print do dev, 2026-12-11).

**A categoria não tem filtro nenhum.** A trilha da tela de categoria só navega entre categorias, e a lista vem na ordem `newest` da rota. Quem quer "lanche sem cebola" precisa sair para a busca, digitar um termo que não quer e reencontrar a categoria na faceta.

**O app do cliente já resolveu os dois casos com o mesmo par.** A busca e a categoria de lá têm o `tune` + `Filtros`, que abre uma folha com a seleção pendente e a contagem antes de aplicar (#51 e #105 do `delivery-client`). O dev desenhou as duas telas do app de mesa nesse molde (ver "Referência de design").

**As duas telas já fazem a mesma consulta.** Ambas chamam `GET /products/v2`. A categoria manda `category_id`, e a busca manda `category_id`, `q`, `sort`, `only_offers` e os dois arrays de ingrediente. A rota aceita tudo isso junto (`SearchProductsRequest` v2 da `delivery-api`), então não há contrato a pedir.

## Objetivo

Nas duas telas, o cliente filtra pelo mesmo botão **Filtros**. Ele abre uma folha com ingredientes (1× incluir, 2× excluir) e ordenação, e na busca também com categoria e promoções. A folha anuncia quantos itens a seleção devolve antes de aplicar. Na busca, o botão substitui a trilha de controles. Na categoria, ele entra em primeiro na trilha e recorta a lista da categoria aberta. Nas duas telas o recorte fica no endereço: recarregar, voltar e compartilhar o link reproduzem a lista.

## Requisitos funcionais

### Botão e folha

- **RF-01** — O botão **Filtros** tem o ícone `tune`, a cor da marca e uma pastilha com quantos filtros estão aplicados (RN-08). Sem filtro, a pastilha some. Ele abre a folha "Filtros".
- **RF-02** — Cabeçalho da folha: o título "Filtros" e a ação de texto **"Limpar tudo"**. Rodapé: **"Cancelar"** e o CTA **"Ver N resultados"** na busca, ou **"Ver N itens"** na categoria (singular: "resultado", "item"). O N é o total que o servidor devolve para a seleção pendente. Sem número, o CTA diz "Ver resultados" ou "Ver itens".
- **RF-03** — Seção **Categoria**, só na busca: chips com o nome e a contagem da faceta. Aparecem as categorias com contagem acima de zero, mais a marcada, e "+ N outras" / "ver menos" revela e esconde as zeradas. A seleção é **única**: tocar em outra troca a marcada, e tocar na marcada a desmarca (RN-03).
- **RF-04** — Seção **Ingredientes**: a legenda "1× incluir · 2× excluir", o campo "Buscar ingrediente" e chips de três estados.
  - O ciclo é neutro → com (ícone `add_circle`) → sem (ícone `do_not_disturb_on`, nome riscado) → neutro.
  - Sem termo aparecem nove chips, com "+ N outros" / "ver menos". Com termo aparecem todos os que casam.
  - Ingrediente escolhido nunca some da seção.
  - A chip cuja próxima parada está lotada fica desabilitada (RN-06).
- **RF-05** — Seção **Promoções**, só na busca: a chip "Só promoções" (RN-09).
- **RF-06** — Seção **Ordenar por**: chips de seleção única, com uma sempre marcada.
  - Na busca: "Mais vendidos", "Melhor avaliados", "Maior desconto", "Menor preço", "Maior preço".
  - Na categoria: as mesmas, sem "Maior desconto".
- **RF-07** — "Limpar tudo" zera o que a folha edita naquela tela e fica desabilitado quando não há o que limpar.
  - Na busca: categoria, ingredientes, promoções e ordenação. O termo fica.
  - Na categoria: ingredientes e ordenação. A categoria fica.
- **RF-08** — "Cancelar", `Esc`, arrastar a folha para baixo e tocar fora descartam a seleção pendente, e reabrir parte do recorte aplicado. Aplicar escreve o recorte no endereço numa navegação só e leva a lista ao topo. Aplicar sem ter mudado nada não navega.

### Busca

- **RF-09** — Com a busca ativa, o cabeçalho fica voltar, campo e **Filtros**, nessa ordem, com o botão à direita do campo. A trilha de controles de hoje sai inteira: ordenação, "Só promoções", ingredientes e categorias passam para a folha. A linha "N resultados para «termo»" com "página X de Y" e a faixa de relaxamento continuam como estão.

### Categoria

- **RF-10** — A trilha da categoria ganha o **Filtros** na primeira posição, antes das categorias. No tablet, a chip de busca continua no fim da trilha.
- **RF-11** — A folha da categoria tem só Ingredientes e Ordenar por, e recorta a lista da categoria aberta. A contagem do CTA é dessa categoria.
- **RF-12** — Ordenação e ingredientes da categoria ficam no endereço: `/menu?category=<id>&sort=…&include_ingredients[]=…&exclude_ingredients[]=…`. Recarregar e abrir o link em outra aba reproduzem a lista, e o voltar do navegador anda entre os recortes, um por vez.
- **RF-13** — Tocar em outra categoria na trilha abre a categoria nova sem filtro.
- **RF-14** — Sem `sort` no endereço, a categoria abre em "Mais vendidos". A trilha dessa categoria na home passa a seguir a mesma ordem (RN-10).
- **RF-15** — Ordenada por "Mais vendidos" e sem ingrediente aplicado, a lista mostra o selo **"Nº 1 mais vendido"** no primeiro item (RN-11).
- **RF-16** — O rótulo "LANCHES · N ITENS" conta a lista filtrada. Um filtro sem resultado mostra o vazio **"Nenhum produto com esses filtros"**, com a ação de limpar os filtros, sem sair da categoria.

## Regras de negócio

- **RN-01 — O endereço é a fonte da verdade do recorte, nas duas telas.** A busca já funciona assim (#44, #80), e a categoria passa a funcionar também. Os nomes dos parâmetros são os de `GET /products/v2` (`searchParamNames`, `src/helpers/search-params.ts`). A escrita usa a API de histórico do navegador, sem ida ao servidor (RN-04 da #80), e preserva o `product` da folha do produto. *Por quê:* é o que dá link compartilhável, voltar entre recortes e recarga sem perder o filtro, sem uma segunda tradução de nomes.

- **RN-02 — Na categoria, a categoria é a rota.** Ela vem do parâmetro `category`, e nenhum controle da tela a altera: a folha não tem seção de categoria, o "Limpar tudo" não a remove e `category_id` nunca aparece no endereço de `/menu`. *Por quê:* trocar de categoria é navegação, e a trilha já faz isso. Com `category` e `category_id` no mesmo endereço, as duas fontes divergiriam no primeiro link montado à mão. É a RN-105.1 do `delivery-client`.

- **RN-03 — Na busca, uma categoria por vez.** `GET /products/v2` aceita `category_id` como **um** inteiro (`'category_id' => ['sometimes', 'nullable', 'integer', 'min:1']`, `app/Modules/Product/Request/Client/V2/SearchProductsRequest.php` na `delivery-api`). O protótipo deixa marcar várias porque filtra em memória, e marcar várias não tem contrato. A seleção é única, e várias categorias ficam fora do escopo.

- **RN-04 — Quem conta é o servidor.** O CTA mostra o `meta.total` de `GET /products/v2` para a seleção pendente, como o seletor da #67 já faz (`useSearchPendingTotal`). Na categoria, a consulta leva o `category_id` da rota. Nada é contado sobre as páginas carregadas. A contagem de cada categoria na faceta ignora o próprio filtro de categoria (`countByCategory` usa `withoutCategory()`), e por isso a seção mostra o número de cada categoria mesmo com uma marcada.

- **RN-05 — O catálogo de ingredientes é do restaurante, não da categoria.** `GET /ingredients` não recorta por categoria, e a ordem é `product_count` decrescente (`src/services/ingredients.ts`). Dentro de uma categoria, escolher um ingrediente pode devolver zero. O CTA anuncia o zero antes de aplicar, e o vazio da RF-16 cuida do resto.

- **RN-06 — No máximo dez ingredientes por lista, e nunca o mesmo nas duas.** A rota recusa as duas coisas com 422 (`max:10` e `assertNoConflictingIngredients`). O estado de cada chip é **derivado** das duas listas, nunca guardado ao lado delas, e escrever um estado tira o id das duas antes de gravar. A chip cuja próxima parada estouraria o teto fica desabilitada. Se o filtro passasse, o parser cortaria o excedente na leitura seguinte, e o cliente veria sumir sem explicação um filtro que escolheu.

- **RN-07 — A tela nunca ordena por algo que não sabe anunciar.** Cada tela tem a sua lista de ordenações (RF-06). Um `sort` fora dessa lista, como o `newest` de um link antigo, vale como ausente, e a lista sai em "Mais vendidos". *Por quê:* senão a pastilha contaria um filtro que nenhuma chip mostra e que o cliente não consegue desfazer, e a lista sairia numa ordem que a tela não nomeia.

- **RN-08 — A pastilha conta o que tira a lista do padrão.** Conta um para a ordenação diferente de "Mais vendidos", um para a categoria marcada, um para cada ingrediente com ou sem e um para "Só promoções". O termo não conta, porque está à vista no campo.

- **RN-09 — "Só promoções" e "Maior desconto" ficam na busca por causa da entrada das ofertas.** O "Ver todas" da trilha de Ofertas da home leva a `/search?sort=discount_desc&only_offers=1` (RF-07 da #129, `HomeOfferRail.tsx:17`). Sem os dois na folha, quem chega por ali veria a pastilha contar dois filtros que nenhuma seção mostra, e só o "Limpar tudo" os tiraria. **É desvio deliberado do desenho, decidido pelo dev em 2026-12-11.** A categoria segue o desenho: sem promoções e com quatro ordenações.

- **RN-10 — A trilha da home é o começo da lista que o "Ver todos" abre.** É a RN-04 da #129: a trilha usa os mesmos filtros e a mesma ordem da listagem da categoria. A ordem padrão da categoria passa a ser `best_selling`, e a da trilha (`fetchCategoryRail`) muda **no mesmo deploy**. Se divergissem, o cliente tocaria em "Ver todos" e veria outros produtos primeiro. A ordem `newest` citada na RN-04 da #129 fica superada por esta spec.

- **RN-11 — O selo de nº 1 sai da posição, não de campo do payload.** `ProductSummary` não traz marca de mais vendido, e o `delivery-client` deriva o selo do mesmo jeito (`CategoryProductItem` da `feat/app-v2`). Com ingrediente aplicado, o primeiro da lista filtrada pode não ser o nº 1 da categoria, e o selo some. Em outra ordenação, o primeiro item é só o primeiro item.

- **RN-12 — `environment=board` em toda chamada de catálogo, injetado no serviço** (`boardCatalogParams`, #21). Isso vale para a listagem da categoria com filtros, para a contagem pendente e para os ingredientes. Sem o parâmetro, a API assume `delivery` e devolve o cardápio errado, sem erro.

- **RN-13 — A listagem continua paginada no envelope v2** (`data` e `meta`, com `has_more` como cursor do servidor). Filtrar não muda isso, e a remoção de duplicata por `public_id` continua (`flattenUniqueProducts`).

- **RN-14 — Este app não tem login, e nenhum filtro fica guardado fora do endereço.** A mesa vem de `session`, e o cardápio continua navegável sem mesa (`browsing`, #20). *Por quê:* o tablet é compartilhado. Um filtro gravado no aparelho passaria o "sem cebola" de quem sentou antes ao próximo cliente.

- **RN-15 — Nenhum alvo de toque abaixo de 44px, e a cor da marca vem do app em runtime.** O Filtros é o `Chip` com `tone="brand"`, nunca a laranja `#FF5A1F` do protótipo, porque a marca muda a cada restaurante (`createBranding`, #112). Com e sem são os tons `include` e `exclude` que o `Chip` do DS já tem (`chip-skin.ts`, `success` e `error` do tema).

- **RN-16 — A stack é a da `feat/indoor-v2`, e o DS vendorado não muda.** O código usa Next 15 App Router, MUI 9 e `styled()`. `src/theme/` e `src/components/ui/` são cópia do `delivery-client` e ficam intocados: a folha e o gatilho nascem fora deles. O que vier do `delivery-client` é portado para dentro deste repo, nunca importado.

## Referência de design

Projeto Claude Design [`8dc9b58e-1b70-4c97-927f-fb5b4ae355e5`](https://claude.ai/design/p/8dc9b58e-1b70-4c97-927f-fb5b4ae355e5), lido em 2026-12-11:

- **`Busca com Filtrar.dc.html`**: busca com termo, celular, escuro. Desenha:
  - o cabeçalho com voltar (44), campo (52) e Filtros (52, `tune`, pastilha);
  - a linha "N resultados para «termo»" com "página 1 de 1";
  - a lista;
  - o vazio "Nenhum resultado com esses filtros";
  - a folha completa: alça, título com "Limpar tudo", Categoria com "+ N outras", Ingredientes com legenda, campo, nove chips e "+ N outros", Ordenar por, e o rodapé "Cancelar" (40%) com "Ver N resultados".
- **`Categoria Filtros na Trilha.dc.html`**: categoria, celular, escuro. Desenha:
  - a trilha com Filtros (44) e as categorias;
  - o rótulo "LANCHES · N ITENS";
  - o selo "Nº 1 mais vendido";
  - o vazio "Nenhum produto com esses filtros" e o fim "Você viu todos os itens desta categoria";
  - a folha com Ingredientes e Ordenar por, e o CTA "Ver N itens".

Os desenhos são a fonte de layout, hierarquia, copy e estados. Cor, fonte, raio, espaçamento e sombra vêm do design system (`design-system/tokens.json`, `src/theme/`, skill `modelo-de-design`), e a implementação usa componentes do projeto (`Chip`, `Overlay`, `Button`, `EmptyState`), nunca o markup do protótipo.

**Desvios deliberados do desenho:**
1. **Categoria de seleção única na busca** (RN-03). O desenho alterna várias.
2. **Promoções e "Maior desconto" na folha da busca** (RN-09).
3. **A prop `quickSorts` do arquivo da categoria não entra.** É sobra de uma iteração anterior ("trilha de filtros rápidos", no `github.md` do projeto) e não é renderizada.
4. **O tablet e o modo claro não estão desenhados.** O tablet é derivado (decisão pendente 5), e o claro sai do tema.

## Fora do escopo

- **Várias categorias ao mesmo tempo na busca**: não há contrato (RN-03).
- **Chips removíveis dos filtros aplicados**: os dois desenhos mostram só o Filtros, e o que está aplicado se vê e se desfaz na folha.
- **Promoções na categoria** (RN-09).
- **Termo de busca na tela de categoria**: quem quer digitar tem `/search`.
- **Contagem de ingrediente escopada pela consulta**: a API não tem (RN-05).
- **O vazio da busca e a faixa de relaxamento** (#44): continuam como estão.
- **Buscas recentes e sugestões de termo** (fora desde a #80).
- **Mudar `GET /products/v2` ou `GET /ingredients`.**
- **A `master` (v1)**: esta frente é só da redesign.

## Critérios de aceitação

**Busca**
- [ ] Em `/search?q=bacon`, o cabeçalho tem voltar, campo e Filtros, e nenhuma trilha de chips embaixo.
- [ ] Digitar a partir da entrada não fecha o teclado nem tira o foco quando o Filtros aparece (RF-02 da #80).
- [ ] A folha abre com Categoria, Ingredientes, Promoções e Ordenar por. A seção Categoria mostra só as categorias com resultado, e "+ N outras" revela as demais.
- [ ] Marcar uma categoria e depois outra deixa só a segunda marcada.
- [ ] Em três toques, um ingrediente passa por com, sem e neutro. "+ N outros" revela o resto do catálogo. Com dez ingredientes "com", as chips neutras ficam desabilitadas.
- [ ] O CTA anuncia "Ver N resultados" e, depois de aplicar, a lista tem N itens. Aplicar sem mudar nada não cria entrada no histórico.
- [ ] "Cancelar", `Esc`, arrastar e tocar fora descartam a seleção, e reabrir mostra o recorte aplicado.
- [ ] A pastilha conta a categoria, cada ingrediente, "Só promoções" e a ordenação diferente de "Mais vendidos", e some sem filtro.
- [ ] O "Ver todas" das Ofertas da home abre a busca com "Só promoções" e "Maior desconto" marcados na folha, e "Limpar tudo" tira os dois.
- [ ] `/search?q=x&sort=newest` lista por "Mais vendidos", sem pastilha, e o pedido não leva `sort=newest`.

**Categoria**
- [ ] A trilha mostra o Filtros antes da primeira categoria, no celular e no tablet. No tablet, a chip de busca segue no fim.
- [ ] A folha da categoria tem só Ingredientes e Ordenar por, com quatro ordenações, e o CTA diz "Ver N itens" com o N da categoria aberta.
- [ ] Aplicar escreve `sort` e os ingredientes no endereço, sem `category_id`. Recarregar e abrir o link em outra aba reproduzem a lista, e o voltar anda entre os recortes.
- [ ] Tocar em outra categoria abre a categoria sem filtro e sem pastilha.
- [ ] `/menu?category=<id>` sem `sort` lista por "Mais vendidos", com o selo no primeiro item. Com ingrediente aplicado ou em outra ordenação, o selo some.
- [ ] A trilha da categoria na home mostra os mesmos primeiros itens que o "Ver todos" abre.
- [ ] Um filtro sem resultado mostra "Nenhum produto com esses filtros" com a ação de limpar, e limpar devolve a lista.
- [ ] Abrir um produto com filtro aplicado e fechar a folha do produto preserva o recorte.

**Geral**
- [ ] Toda chamada a `GET /products/v2` e a `GET /ingredients` leva `environment=board`.
- [ ] As duas telas e a folha funcionam em modo claro e escuro, e no celular, no tablet em pé e no tablet deitado.
- [ ] Folha e Filtros funcionam com teclado, e o foco volta ao Filtros ao fechar.
- [ ] Nenhum alvo abaixo de 44px, e o Filtros usa a cor da marca do restaurante, não a do protótipo.
- [ ] `npx tsc --noEmit`, `npx eslint src app scripts` e o build limpos. `src/theme/` e `src/components/ui/` intocados.

## Decisões pendentes

| # | Tema | Recomendação default |
|---|------|----------------------|
| 1 | O Filtros na entrada da busca, sem termo | Não aparece. A entrada fica com voltar e campo, e o Filtros entra quando a busca fica ativa. O campo não remonta, só encolhe (RF-02 da #80). Sem resultado não há faceta para a seção de categoria nem total para o CTA. |
| 2 | Posição da seção Promoções | Entre Ingredientes e Ordenar por, encostada na ordenação "Maior desconto" com que o link das ofertas chega. |
| 3 | Posição de "Maior desconto" na ordenação | Entre "Melhor avaliados" e "Menor preço", a ordem da RF-14 da #44 (`search-sort.ts`) sem "Novidades". |
| 4 | Vazio da categoria filtrada | O `EmptyState` do DS com o título do desenho e a ação "Limpar filtros", que volta à categoria sem filtro. O desenho tem só o texto, e a ação é o caminho de volta que o tablet compartilhado precisa. |
| 5 | Tablet, que não está desenhado | A folha sobe pelo `Overlay` (folha embaixo no celular, painel centrado acima do breakpoint), sem consultar breakpoint no componente. O Filtros tem a altura do campo (52) no cabeçalho da busca e a do `control-md` (44) na trilha da categoria. As margens são as do `tabletGutter`. |
| 6 | Onde mora o código compartilhado | Em `src/components/filters/`: a folha, o gatilho, a seleção pendente e a descrição da tela. O que só a busca usava e fica sem uso sai na task 01. |

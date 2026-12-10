# Spec — Banner, título do app e estado da cozinha na home da redesign

**Status:** rascunho
**Criada em:** 2026-12-10
**Escopo:** front-end (`feat/indoor-v2`; nenhum contrato novo)
**Issue:** [#123](https://github.com/sgrande-delivery/delivery-indoor/issues/123)

## Contexto

A home do cardápio da redesign (`MenuHomeScreen`, `src/components/menu/MenuHomeScreen.tsx:73-93` na `origin/feat/indoor-v2` `081fc35`) abre direto na trilha de categorias. O cliente sentado à mesa não vê a capa nem o nome do app. A única pista de que a cozinha está fechada aparece quando ele chega à sacola e o envio está travado (`use-send-block.ts:29`): ele monta o pedido inteiro antes de saber que não vai sair.

A `master`, que está no ar, já mostra isso na home: capa (`src/components/index/Cover.tsx`), logo, nome e descrição, e um "aberto/fechado" que lê `is_kitchen_open` (`src/components/index/Info.tsx:106,126`). **Sem esta feature, o corte da redesign para a `master` tira da mesa uma informação que ela tem hoje.**

O `delivery-client` já resolve essa área na home mobile (`origin/master` `226c7e9f`, spec [#173 de lá](https://github.com/sgrande-delivery/delivery-client/tree/master/.claude/sdd/173-home-mobile-refresh)) com dois componentes. O `HomeHeader` mostra o logo num círculo com anel na cor do estado, o título e a descrição. O `MenuHero` é a capa com o selo de aberto/fechado. Os tokens dos dois (`menuHeroMetrics`, `homeHeaderMetrics`, `homeHeaderSkeletonMetrics`) já vieram com o DS para `src/theme/component-tokens.ts:685,730,795` da v2. O que falta são os componentes e os campos de marca que eles leem.

## Objetivo

A home da v2 passa a abrir como a do client: no celular, com o cabeçalho de identidade (logo, título e descrição do app) e o banner com a capa do app; no tablet, só com o banner, porque a `TableTopBar` já mostra o logo e o título. Sobre o banner, um chip diz se a **cozinha** está aberta ou fechada e muda sozinho quando o PDV abre ou fecha a cozinha, sem recarregar a tela.

## Requisitos funcionais

- **RF-01** — No celular, a home mostra, nesta ordem: o cabeçalho de identidade, o banner, a trilha de categorias e as trilhas de hoje. É a ordem do `HomeScreen` do client (`HomeScreen.tsx:50-52`).
- **RF-02** — O cabeçalho de identidade, que só existe no celular, mostra o logo num círculo com anel, o título do app como `<h1>` e a descrição sob ele. O anel fica verde (`success`) com a cozinha aberta e vermelho (`error`) com ela fechada. Sem logo, o círculo fica vazio. Sem título, a linha do nome não monta. Sem descrição, a linha da descrição não monta.
- **RF-03** — O banner mostra a capa do app recortada em `cover`, sob o gradiente do token, num cartão com altura, raio e sombra de `menuHeroMetrics`. Sem capa nenhuma, o cartão aparece com a superfície inversa e o gradiente, e o chip continua.
- **RF-04** — No canto superior esquerdo do banner fica o chip da cozinha. Aberta: fundo `secondary`, ponto verde pulsando e o texto "Cozinha aberta". Fechada: fundo `error`, sem ponto, o texto "Cozinha fechada" e a capa em escala de cinza (`closedCoverGrayscale`). A copy é a da decisão pendente 1.
- **RF-05** — No tablet (em pé e deitado), a home mostra o banner com o chip e não mostra o cabeçalho de identidade. O banner entra no topo da região que rola, abaixo da trilha de categorias fixa (decisão pendente 4).
- **RF-06** — Quando o PDV abre ou fecha a cozinha, o chip, o anel e a escala de cinza da capa mudam sem recarga, pelo `kitchen_state_changed` que o app já ouve. O envio recusado com cozinha fechada também fecha o chip na hora, pelo `setQueryData` que já existe (`use-send-order.ts:143-148`).
- **RF-07** — Enquanto a home carrega, o skeleton tem a forma do conteúdo: no celular, o círculo e as duas barras do cabeçalho e o retângulo do banner; no tablet, só o retângulo do banner. A mesma forma aparece se o cardápio já carregou e a marca ainda não resolveu.
- **RF-08** — A marca resolvida (`createBranding`) passa a ter `description`, `coverDesktopUrl` e `coverMobileUrl`, campo a campo com fallback para o restaurante e com os nomes do client.

## Regras de negócio

- **RN-01 — O chip é da cozinha, e a fonte é `restaurant.is_kitchen_open`, a mesma que trava o envio.** O chip lê `useRestaurant().data?.is_kitchen_open`, o mesmo dado de `use-send-block.ts:29`. *Por quê:* na mesa, quem decide se o pedido sai é a cozinha, e não a loja. A loja que pausa a entrega (`is_open: false`) continua atendendo o salão (`use-send-block.ts:18-19`), e o `use-restaurant-state-socket.ts:17` de propósito não ouve o estado da loja. O `MenuHero` do client lê `is_open`. Copiá-lo como está mostraria "fechado" numa mesa que pode pedir. Se o chip e o CTA lerem o mesmo campo, eles não podem divergir.

- **RN-02 — Sem estado da cozinha conhecido, não há chip.** Com o `/restaurants` em erro e sem dado em cache, o chip não renderiza, e o anel do logo fica na cor neutra (`surface.line`), nem verde nem vermelho. O banner e o cabeçalho continuam, com a marca do app (o `useBranding` resolve com `restaurant: null`, `use-branding.ts:11-17`). *Por quê:* afirmar "aberta" sem saber leva a um pedido recusado, e afirmar "fechada" sem saber afasta um pedido que sairia. É o mesmo critério do envio: "o restaurante não lido, ou com erro, não trava" (`use-send-block.ts:19`).

- **RN-03 — O socket é gatilho, não fonte, e não entra listener novo.** A mudança chega pelo `kitchen_state_changed` do `/client`, que invalida o restaurante (`use-restaurant-state-socket.ts:33,49,54`), e o chip lê o `GET /restaurants` relido. A feature não registra `socket.on` nenhum. *Por quê:* o listener existe uma vez, montado no `App` (`RestaurantStateListener`), já tem o `socket.off` e a releitura depois de reconectar. Um segundo listener seria uma segunda conexão ao `/client` e um segundo cleanup para esquecer. O evento é o de `delivery-socket-api` `src/nestjs/modules/restaurant/events.ts:3`.

- **RN-04 — A marca vem do app, campo a campo, com fallback para o restaurante, pelo resolvedor único.** `description` = `app.description` → `restaurant.description`. `coverDesktopUrl` = `app.cover_desktop_url` → `restaurant.cover.imageUrl`. `coverMobileUrl` = `app.cover_mobile_url` → `restaurant.mobile_cover.imageUrl`. "Vazio" é o que o `firstText` decide: `null`, texto vazio ou só espaço. O título e o logo do cabeçalho são o `title` e o `logoThumbUrl` que o `createBranding` já resolve (`branding.ts:51,53`). *Por quê:* são as RN-01, RN-03 e RN-04 da [#112](../112-indoor-app-branding/spec.md). Nenhum componente lê `cover`, `mobile_cover` nem `description` direto de `restaurant`, e o `grep` da RN-04 de lá continua vazio fora de `src/branding/`.

- **RN-05 — O cabeçalho usa a miniatura, não o logo cheio.** O círculo tem 46px. O `logoThumbUrl` (`app.logo_url` → `restaurant.image.imageThumbUrl` → `restaurant.image.imageUrl`) é o mesmo que a barra do tablet usa. *Por quê:* o client lê `logoUrl` (`restaurant.image.imageUrl` no fallback) porque lá não existe miniatura na cadeia. Aqui existe, e baixar a imagem cheia para 46px é peso sem ganho. Também evita um quarto campo novo na marca.

- **RN-06 — Cada formato tem a sua capa.** No celular, `coverMobileUrl ?? coverDesktopUrl`, a regra do `MenuHero` do client. No tablet, `coverDesktopUrl ?? coverMobileUrl` (decisão pendente 3). *Por quê:* o tablet deitado tem 1180px de largura. Uma capa de celular esticada a essa largura num cartão de 180px de altura corta quase tudo da imagem, e a capa de desktop foi pensada para essa proporção.

- **RN-07 — O formato é escolhido por CSS, nunca por hook de media query, e a capa escondida não é baixada.** O cabeçalho de identidade e o banner de cada formato estão no HTML do servidor, e o formato inativo fica em `display: none` (`tabletShellMediaQuery`, como em `AppShell.tsx:21-22` e `PhoneOnly.tsx`). *Por quê:* um hook trocaria a árvore na hidratação e remontaria a home. Se as duas capas carregassem em modo `eager`, o celular baixaria também a capa do tablet. Isso se verifica na aba de rede (critério de aceitação).

- **RN-08 — O banner não pisca a marca errada.** Enquanto `useBranding()` é `null`, o lugar do banner e do cabeçalho é skeleton, e nunca o cartão vazio seguido da capa um quadro depois. *Por quê:* é a RN-09 da #112 aplicada à capa: o `useBranding` só resolve quando `/restaurants` e `/apps/{id}` terminaram. Mostrar a capa do restaurante enquanto o app não chegou trocaria a imagem diante do cliente.

- **RN-09 — O fechado não diz quando abre.** O chip escreve "Cozinha fechada" e mais nada. *Por quê:* `working_hours` é texto livre, e não há campo de próxima abertura da cozinha no contrato. É a RN-173.4 do client, que pelo mesmo motivo tirou o "abre às 18:00" do desenho.

- **RN-10 — Nada do bloco é alvo de toque.** O banner, o chip e o cabeçalho não são link nem botão (`pointerEvents: 'none'` no conteúdo, como no client), e não ganham ação nesta feature. *Por quê:* não há destino desenhado. Um banner que parece clicável e não faz nada é pior que um que não parece. Se um dia ganhar ação, o alvo segue o mínimo de 44px do tablet compartilhado.

- **RN-11 — A cor do chip e do anel vem do tema em runtime.** O fundo do chip aberto é `secondary`, a cor da marca resolvida do app, que muda por restaurante. O fechado e o anel fechado são `error`, e o ponto e o anel aberto são `success`. Nenhum hex fica solto no componente. *Por quê:* hardcodar a cor do tenant de referência quebra todo restaurante que não é o de teste (skill `modelo-de-design`, "A cor da marca não é fixa").

- **RN-12 — O bloco não depende da mesa.** No estado `browsing` (sem mesa, "o cardápio abre só para olhar", `browsable-routes.ts:7`), a home mostra o cabeçalho, o banner e o chip como com a mesa. *Por quê:* a marca e o estado da cozinha são da loja, e não da movimentação (RN-07 da #112). Quem não tem mesa também se beneficia de saber que a cozinha está fechada.

- **RN-13 — Stack da `feat/indoor-v2`, e o DS não é bifurcado.** MUI 9 com `styled()`, `next/image` e os tokens de `src/theme/`. Os componentes novos ficam em `src/components/menu/`, com os nomes do client (`MenuHero`, `MenuHeroSkeleton`, `HomeHeader`, `HomeHeaderSkeleton`), e **não** em `src/components/ui/` nem `src/theme/`, que são cópia do client. Nenhum token é editado aqui. Nada disso vai para a `master`. *Por quê:* CLAUDE.md, "Duas stacks, duas branches", e a skill `modelo-de-design`, "O DS é vendorado, não bifurcado". Um token mexido aqui vira conflito no próximo sync.

## Referência de design

**Não nasce protótipo novo** (decisão do dev, 2026-12-10). A referência é o canvas do client, [Brasa Punch](https://claude.ai/code/artifact/00f39abb-79e7-4225-ab1a-18a339df7e41), página `Brasa Punch - Inicio`, nas células `Início · aberto`, `Início · fechado` e `Início · skeleton`. Delas valem o layout, a hierarquia e os estados do cabeçalho de identidade e do hero. Valem também na transcrição que o client já fez em código, `MenuHero.tsx`, `HomeHeader.tsx` e os dois skeletons em `origin/master` `226c7e9f`. Ficam fora a copy do selo (é da cozinha, RN-01 e decisão pendente 1), as pills de entrega e o selo `Teste`.

O canvas do indoor, [Brasa Punch Indoor](https://claude.ai/artifact/E8mKAq2MKaCRXcRVLeDh1u), **não desenha** essa área. Os artboards `Cardápio · tablet deitado · 3 colunas` e `Cardápio · tablet em pé · 2 colunas` continuam como fonte do resto da home do tablet, e o lugar do banner neles é a decisão pendente 4.

Token (cor, fonte, raio, espaçamento, sombra) vem do design system: `src/theme/component-tokens.ts` e `design-system/tokens.json`, nunca do canvas. A implementação é sempre componente do projeto.

## Fora do escopo

- **A `master`.** Ela já mostra capa, nome e estado da cozinha na home (`Cover.tsx`, `Info.tsx`) e não muda.
- **As pills do hero do client** (tempo de entrega e "Entrega grátis"). Na mesa não há entrega. O tempo de preparo é a decisão pendente 2.
- **O estado da loja (`is_open`)** e o seu evento no `/client`. Ver RN-01.
- **O selo `Teste` (`AppTestingBadge`)** e o `environment` do app, fora do escopo desde a #112.
- **A categoria (`/menu`) e a busca (`/search`).** No client o hero também aparece no `/cardapio` (RN-173.10 de lá), mas o pedido aqui é a página inicial. As duas telas continuam como estão.
- **Ação no banner** (link, toque, carrossel). Ver RN-10.
- **Mudar a `TableTopBar`.** No tablet, o título continua só nela.
- **Migrar o `use-send-block` para um hook compartilhado de estado da cozinha.** Os dois já leem o mesmo campo da mesma query (RN-01).

## Critérios de aceitação

- [ ] Celular, cozinha aberta: cabeçalho (logo com anel verde, título e descrição do app), banner com a capa de celular do app, chip "Cozinha aberta" com o ponto pulsando, e a trilha de categorias abaixo.
- [ ] Celular, cozinha fechada: anel vermelho, capa em escala de cinza e chip "Cozinha fechada" sem ponto.
- [ ] Tablet deitado (1180 × 820) e em pé (820 × 1180): só o banner, com a capa de desktop do app, no topo da região que rola e abaixo da trilha fixa, alinhado à margem da grade. Nenhum cabeçalho de identidade duplica a `TableTopBar`.
- [ ] Com a home aberta, fechar e reabrir a cozinha pelo PDV troca o chip, o anel e a escala de cinza sem recarga.
- [ ] Um envio recusado com `kitchen-closed` fecha o chip no mesmo instante em que trava o CTA.
- [ ] App de mesa sem capa e sem descrição, com o restaurante tendo as duas: a home mostra a capa e a descrição do restaurante. Sem capa nos dois: o cartão com a superfície inversa e o chip, sem `<img>` quebrada.
- [ ] Sem `NEXT_PUBLIC_APP_ID`: a home mostra título, logo, descrição e capas do restaurante, como a `master`.
- [ ] Com o `/restaurants` respondendo erro: banner e cabeçalho com a marca do app, sem chip e com o anel neutro. Nenhuma tela de erro por causa disso.
- [ ] Carga a frio: skeleton com a forma do banner (e do cabeçalho no celular) enquanto a marca não resolve, e nenhum quadro com a capa de outra fonte antes da resolvida. O cartão escuro com o chip enquanto a imagem baixa é aceito (review da #124).
- [ ] Na aba de rede do celular, a capa do tablet não é baixada, e no tablet a do celular não é.
- [ ] Sem mesa (`browsing`, depois de "Ver o cardápio"): o bloco aparece igual.
- [ ] Modo escuro: o banner e o chip legíveis, e o cabeçalho com a tinta do tema escuro.
- [ ] `prefers-reduced-motion: reduce`: o ponto não pulsa.
- [ ] `grep` sem leitura de `cover`, `mobile_cover`, `description` nem `image` do restaurante fora de `src/branding/`, em `src/` e `app/`.
- [ ] `npx next typegen && npx tsc --noEmit`, `npx eslint src app scripts` e o build com as vars de restaurante injetadas passam.

## Decisões pendentes

| # | Tema | Recomendação default |
|---|------|----------------------|
| 1 | Copy do chip. O client escreve "Aberto agora" e "Fechado", do estado da loja | **"Cozinha aberta" e "Cozinha fechada".** O chip é da cozinha (RN-01), e "aberto" sozinho se lê como a loja. As palavras são as que o app já usa no bloqueio do envio ("A cozinha está fechada agora", `send-failure.ts:34`) |
| 2 | Pill de tempo de preparo (`configs.board_time`), que a v1 mostra ao lado do status ("N minutos", `Info.tsx:131-137`) | **Não entra.** O pedido não pede, o desenho não tem, e a v1 a condiciona a `delivery_time > 0` (`Info.tsx:131`), então a regra de quando ela aparece não está clara. Fica como follow-up se o produto quiser |
| 3 | Qual capa no tablet | **`coverDesktopUrl` primeiro, `coverMobileUrl` no fallback** (RN-06). No celular continua a regra do client |
| 4 | Lugar e medida do banner no tablet, que nenhum artboard desenha | **Primeiro item da região que rola, abaixo da trilha de categorias fixa, com a altura (180), o raio e a sombra do token e a margem lateral do `tabletGutter`.** Fixar 180px no cabeçalho tiraria quase um quarto da altura do tablet deitado (820), e a trilha é a navegação. Inventar outra altura seria desenho sem fonte |

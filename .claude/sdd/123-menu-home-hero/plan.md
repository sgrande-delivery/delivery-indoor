# Plan — Banner, título do app e estado da cozinha na home da redesign

**Spec:** [spec.md](./spec.md)
**Issue da feature:** [#123](https://github.com/sgrande-delivery/delivery-indoor/issues/123)
**Branch de trabalho:** uma por task (`task/<id>-<slug>`), cortada da `feat/indoor-v2`. Nada aqui vai para a `master` antes do corte da redesign.

## Abordagem técnica

As referências de linha são da `origin/feat/indoor-v2` `081fc35` e, no client, da `origin/master` `226c7e9f`.

### O que já existe e é reaproveitado

- **Tokens.** `menuHeroMetrics` (`src/theme/component-tokens.ts:685`), `homeHeaderMetrics` (`:730`) e `homeHeaderSkeletonMetrics` (`:795`) já vieram com o DS, iguais aos do client, e são importados como estão. `staticSurfaces` (`src/theme/surfaces.ts:46`) dá a superfície inversa do cartão sem capa.
- **Marca.** `useBranding()` (`src/hooks/use-branding.ts:8-19`) só resolve quando `/restaurants` e `/apps/{id}` terminaram, e devolve `null` antes disso. O `createBranding` (`src/branding/branding.ts:41-55`) já tem `firstText`, `title` e `logoThumbUrl`.
- **Estado da cozinha.** `useRestaurant()` (`src/hooks/use-restaurant.ts:9-11`, `staleTime: Infinity`) traz `is_kitchen_open`. O `RestaurantStateListener`, montado no `App` (`src/App.tsx:31`), invalida a query no `kitchen_state_changed` e depois de reconectar (`use-restaurant-state-socket.ts:33-59`). O envio recusado já grava `is_kitchen_open: false` na mesma query (`use-send-order.ts:143-148`). **Nenhum listener novo.**
- **Formato por CSS.** `PhoneOnly` (`src/components/menu/PhoneOnly.tsx`) esconde no tablet. `tabletGutter` e `phoneGutter` (`src/components/menu/tablet-gutter.ts`) alinham à margem da grade. `tabletShellMediaQuery` (`src/components/shell/shell-metrics.ts`) é o corte.
- **Home.** `MenuHomeScreen` (`src/components/menu/MenuHomeScreen.tsx:38-95`) monta `MenuScreenLayout` (`header` fixo no tablet, que rola com a página no celular, e a região que rola), e `MenuSkeleton` (usado só pela home) é o carregando.
- **Imagem.** `next/image` já é usado com a origem da marca (`OfferCard.tsx`, `ProductGridCard.tsx`), e o `next.config.ts:4-6` libera `s3.sa-east-1.amazonaws.com/sg-delivery/**`, o mesmo padrão do client.

### Contratos consumidos (todos já em uso na v2)

| Origem | Campo ou evento | Para quê |
|---|---|---|
| `GET /restaurants` | `is_kitchen_open`, `description`, `cover.imageUrl`, `mobile_cover.imageUrl` | estado do chip e fallback da marca |
| `GET /apps/{NEXT_PUBLIC_APP_ID}` | `description`, `cover_desktop_url`, `cover_mobile_url` | a marca do app ([#112](../112-indoor-app-branding/plan.md)) |
| socket `/client` | `kitchen_state_changed` (`delivery-socket-api` `src/nestjs/modules/restaurant/events.ts:3`) | só gatilho de releitura (RN-03) |

### Task 01 — capas e descrição na marca, e o banner com o chip da cozinha

- **`src/branding/branding.ts`.** A `Branding` ganha `description`, `coverDesktopUrl` e `coverMobileUrl`, todos `string | null`, resolvidos com `firstText` na cadeia da RN-04. Os nomes são os do client (`branding.ts:19,101` lá), e o `defaultBranding` acompanha. **Os três campos entram juntos aqui**, mesmo a `description` sendo usada só pela 02: assim a 02 não toca no resolvedor.
- **`src/components/menu/MenuHero.tsx` (novo).** Tradução do `MenuHero` do client. O que muda:
  - **Props:** `coverUrl: string | null` e `isKitchenOpen: boolean | null`. Saem `deliveryTime` e `hasFreeDelivery`, e com eles `Content`, `Meta` e `MetaItem` (spec, "Fora do escopo"). A capa chega por prop, e não pelo `useBranding()` de dentro, porque cada formato passa a sua (RN-06).
  - **Os três estados do chip:** `true` é o aberto, `false` é o fechado com a capa em cinza, e `null` não renderiza o `Status` (RN-02). A cor é do tema: `secondary` no aberto, `error` no fechado e `success` no ponto (RN-11).
  - **Copy:** "Cozinha aberta" e "Cozinha fechada", em constante no arquivo (decisão pendente 1 da spec).
  - **Margem:** o `Wrapper` aplica `tabletGutter('paddingInline')` como argumento à parte do `styled` (o aviso está em `tablet-gutter.ts:11`). No celular fica o `wrapperPaddingInline` (18, o `phoneGutter`).
  - **Imagem:** a `Cover` sai **sem `priority`** (`loading="lazy"`) — ver "Decisões arquiteturais". O `sizes` é de cada formato.
  - **Movimento:** o pulso e o corte de `prefers-reduced-motion` vêm do client como estão.
- **`src/components/menu/MenuHeroSkeleton.tsx` (novo).** Port do client, com a mesma margem do `MenuHero`.
- **`src/components/menu/TabletOnly.tsx` (novo).** O par do `PhoneOnly`: `display: none`, e `display: block` dentro de `tabletShellMediaQuery`.
- **`MenuHomeScreen`.** Lê `useBranding()` e `useRestaurant()` uma vez cada, e deriva `isKitchenOpen = restaurant.data?.is_kitchen_open ?? null`. No `header`, antes dos avisos e da trilha, entra `<PhoneOnly>` com o hero de capa `coverMobileUrl ?? coverDesktopUrl`. No começo de `<Root>`, na região, entra `<TabletOnly>` com o hero de capa `coverDesktopUrl ?? coverMobileUrl`. Com `branding === null`, cada lugar mostra o `MenuHeroSkeleton` (RN-08).
- **`MenuSkeleton`.** Ganha o retângulo do banner na posição de cada formato: no celular, acima da `ChipRow`; no tablet, abaixo dela, com o mesmo par `PhoneOnly`/`TabletOnly`.
- **Medir antes de dar por pronto:** o host das capas e logos do app de teste local e das lojas que o dev indicar, contra o `remotePatterns` (ver "Riscos").

### Task 02 — cabeçalho de identidade no celular

- **`src/components/menu/HomeHeader.tsx` (novo).** Tradução do `HomeHeader` do client. O que muda:
  - **Props:** `title`, `description`, `logoUrl` (o `logoThumbUrl` da marca, RN-05) e `isKitchenOpen: boolean | null`.
  - **Anel:** `success` com `true`, `error` com `false` e `surface.line` com `null` (RN-02).
  - **Sem o selo:** sai o `AppTestingBadge`. A `NameRow` continua `flex`, para um sync futuro com o client não reestruturar a linha.
  - **Texto:** o nome é o `<h1>` da página, e o logo vai com `alt=""`, porque o nome está ao lado.
- **`src/components/menu/HomeHeaderSkeleton.tsx` (novo).** Port do client.
- **`MenuHomeScreen`.** O `HomeHeader` entra como primeiro item do `header`, dentro de um `PhoneOnly`. O hero da 01 vem logo depois, e a ordem fica a do client (`HomeScreen.tsx:50-52`). Com `branding === null`, entra o `HomeHeaderSkeleton`.
- **`MenuSkeleton`.** O `HomeHeaderSkeleton` entra acima do banner, só no celular.

## Decisões arquiteturais

- **Port do client, e não componente novo nem primitivo do DS.** Os arquivos ficam em `src/components/menu/` com os nomes de lá (RN-13), como já ficaram `HomeOfferRail` e `HomeProductRail`. Nada entra em `src/components/ui/` nem em `src/theme/`. Assim, o diff contra o client mostra só o que é da mesa: cozinha no lugar da loja, o estado `null`, a capa por formato e a falta das pills.
- **O estado da cozinha é lido uma vez, na tela, e desce por prop como `boolean | null`.** É o desenho do client (`isOpen` por prop, `HomeScreen.tsx:51`) com um terceiro valor para o "não sei" (RN-02). Um hook `useIsKitchenOpen` só embrulharia uma linha, e o `use-send-block` continua lendo o mesmo campo direto (spec, "Fora do escopo").
- **Cada formato tem a sua montagem, por CSS, e a capa é `lazy`.** No celular o banner fica no `header` do `MenuScreenLayout`, acima da trilha. No tablet ele fica na região que rola, abaixo da trilha fixa (decisão pendente 4). Um nó só não ocupa as duas posições sem hook de media query, e a RN-07 proíbe o hook. Com `loading="lazy"`, o navegador não baixa imagem em `display: none`, porque ela nunca entra no viewport. Com `priority` (eager e preload), as duas capas seriam baixadas em todo aparelho. O custo é a capa visível começar a baixar depois do layout, e não no preload. É aceitável num cartão de 180px. O skeleton cobre a espera da marca, e não a da imagem: enquanto a imagem baixa, o cartão aparece escuro com o chip (review da #124).
- **A marca nula é skeleton, e não cartão vazio.** O cartão sem capa (`staticSurfaces.inverse`) é o estado final de quem não tem capa nenhuma. Ele não serve de carregando, porque viraria a "troca de imagem diante do cliente" da RN-08.

## Tasks

| # | Task | Issue | Arquivo | Depende de | Status |
|---|------|-------|---------|------------|--------|
| 01 | Capas e descrição na marca resolvida, e o banner da home com o chip da cozinha (celular e tablet, com skeleton) | [#124](https://github.com/sgrande-delivery/delivery-indoor/issues/124) | [124-menu-home-hero-kitchen-chip.md](./tasks/124-menu-home-hero-kitchen-chip.md) | — | executada |
| 02 | Cabeçalho de identidade no celular: logo com anel do estado da cozinha, título e descrição do app (com skeleton) | [#125](https://github.com/sgrande-delivery/delivery-indoor/issues/125) | [125-menu-home-identity-header.md](./tasks/125-menu-home-identity-header.md) | 01 | pendente |

Status: `a especificar` → `pendente` → `executada` → `shipped`.

## Ordem de execução

1. **`01` primeiro.** Ela leva os três campos novos da marca, o `TabletOnly` e o encaixe por formato no `MenuHomeScreen` e no `MenuSkeleton`. É a parte que o tablet vê, e sozinha já entrega o chip da cozinha nos três formatos.
2. **`02` depois, cortada da branch da `01` enquanto ela não mergear.** As duas mexem no `header` do `MenuHomeScreen` e no `MenuSkeleton`, então em paralelo dariam conflito nas mesmas linhas. A `02` não toca no resolvedor nem no tablet.

Nenhuma ordem de deploy com outro repo: os três contratos já estão em produção e em uso na v2.

## Riscos conhecidos

- **Host de imagem fora do `remotePatterns`.** O `next/image` lança no render quando o host da `src` não está liberado, e a home cairia no `error.tsx`. O padrão (`next.config.ts:4-6`) é o mesmo do client, que mostra as mesmas capas do app em produção, e `OfferCard` e `ProductGridCard` já passam imagem da API por ele. Mas capa e logo do restaurante nunca passaram pelo `next/image` na v2: o logo da barra é `<img>`. A `01` mede o host antes de dar por pronto. Se aparecer um fora do padrão, ela para e leva ao dev, sem trocar para `<img>` nem `unoptimized` por conta própria.
- **`homeHeaderSkeletonMetrics.barWidth` é provisório no próprio client** (`component-tokens.ts:789-794`), até a célula `Início · skeleton` ser medida lá. Aqui ele é usado como está (RN-13), e a correção vem no sync.
- **O tablet não tem desenho desta área** (decisão pendente 4). A posição e a medida do banner no tablet são a recomendação default, e não uma transcrição. A `01` registra prints dos dois formatos de tablet no PR, para o produto validar antes do corte.

## Aprendizados que valem para as próximas tasks

- **A API local responde perto de 5 s por requisição, e o `/apps` às vezes estoura o timeout de 5 s do `fetchApp`.** Quando isso acontece, a carga cai na marca do restaurante. Em teste no navegador, espere a condição (o chip ou o cartão visível) e não um tempo fixo. Medido na #124.
- **Teste de fallback de marca sem mexer no banco:** use o `page.route` do Playwright reescrevendo o JSON do `/apps/**` e do `/restaurants`. Assim os dados do restaurante 1, que é compartilhado, não mudam. Para atrasar a marca sem cair no timeout do `fetchApp`, atrase o `/restaurants`, que não tem timeout, e não o `/apps`.
- **Estado da cozinha em tempo real sem o `delivery-socket-api`:** o `/restaurants` não tem cache, então `update restaurants set is_kitchen_open=…` aparece na hora. O evento sai de um stub `socket.io` (o pacote do `node_modules` do socket) que aceita qualquer namespace e emite `kitchen_state_changed` no `/client` por HTTP. O app aponta para ele com `NEXT_PUBLIC_SOCKET`.
- **O envio de pedido não roda na API local enquanto o checkout dela estiver na branch de outra sessão.** O `POST /cart` responde 500 (`carts.order_id` sem migration). Não rodar migration em banco compartilhado. Medido em 2026-12-10.

# 147 — Favicon com a marca do app e arte nova da plataforma, na master

**Issue:** [#147](https://github.com/sgrande-delivery/delivery-indoor/issues/147)
**Feature:** [Favicon e ícone do app de mesa com a marca do app](../spec.md) — issue #146
**Tipo:** feature
**Repo:** delivery-indoor
**Depende de:** (nenhuma)
**Status:** executada

## Objetivo

O favicon do app de mesa em produção passa a ser o logo da marca: o `logo_url` do app; sem ele, o logo do restaurante; e a arte nova da plataforma só quando não há nenhum dos dois. A arte antiga do losango sai do favicon e da tela de carregamento inicial, trocada pela arte nova, copiada byte a byte do `delivery-client`. Nada muda no layout, no manifest nem no resto do `<head>`.

## Contexto

- **Estado atual na `origin/master` (`3775651`):**
  - `pages/_document.tsx:79` — `<link rel="icon" href="/images/favicon.png" />`, fixo em toda loja.
  - `pages/_document.tsx:147-152` — o `getInitialProps` já lê `/restaurants` e `fetchApp(api)` em paralelo e monta `createBranding(app, response.data)` (desde a #116). O `themeColor` sai dela em `:177`, e o tipo `DocumentProps` está em `:11-18`.
  - `src/branding/branding.ts:76` — `logoUrl: firstText(app?.logo_url, restaurant?.image?.imageUrl)`, já na ordem da RN-01.
  - `src/components/loading/InitialLoading.js:46` — `<img className="logo" src="/images/logo192.png" alt="Logo Sgrande Delivery" />`, com 100px de largura (`:35-37`).
  - `public/images/favicon.png` (sha1 `e8e43361…`) e `public/images/logo192.png` (sha1 `6ee14736…`) são a arte antiga. Os dois têm 192×192.
  - Não existe `src/branding/platform.ts` na `master`.
- **Cobre:** RF-01 a RF-04, RN-01, RN-02, RN-03, RN-06, RN-07 (no que toca o favicon), RN-10 e RN-12 da spec.
- **Decisão pendente 2 da spec (default seguido):** a `master` não ganha ícone composto, `apple-touch-icon` nem mudança no manifest. O manifest (`pages/_document.tsx:155-173`) continua como está.
- **Armadilhas do plan:**
  - O `.env.production` aponta para a produção de verdade. `next build` e `next start` sempre com `NEXT_PUBLIC_API` local.
  - O `fetchApp` tem timeout de 5 s e nunca rejeita. Esta task não mexe nele.
  - Na `master`, imagem e nome se medem no DOM sem `script`, porque o `__NEXT_DATA__` carrega o restaurante inteiro.

## Mudanças

### 1. Constantes da plataforma

`src/branding/platform.ts` (novo):

```ts
/**
 * A arte da plataforma, que não vem da API: nem o app nem o restaurante a expõem.
 * Os arquivos são cópia byte a byte dos de `delivery-client` (origin/master, sha1 fcf298e9…);
 * quando o client trocar a arte, a troca aqui é uma nova cópia (RN-03 da #146).
 */
export const PLATFORM_FAVICON_SRC = '/images/favicon.png';
export const PLATFORM_LOGO_SRC = '/images/logo192.png';
```

O docblock fica com as palavras do implementador, mas precisa dizer de onde vem a arte e por que é constante. Os nomes são os do client (`src/branding/platform.ts:20-27` de lá).

### 2. Favicon da marca no `_document`

`pages/_document.tsx` (alterado):

```diff
 type DocumentProps = {
   gaId: string;
   pixelId: string;
   themeColor: string;
+  faviconUrl: string;
   googleLogin: boolean;
```

```diff
-          <link rel="icon" href="/images/favicon.png" />
+          <link rel="icon" href={faviconUrl} />
```

E no `getInitialProps`, ao lado do `themeColor` (`:177`):

```diff
     themeColor: branding.palette.primary,
+    faviconUrl: branding.logoUrl ?? PLATFORM_FAVICON_SRC,
```

Continua uma declaração só (RN-02). Nenhum outro `<link rel="icon">` entra no `_document` nem em `next/head` de página. Conferir com `grep -rn 'rel="icon"\|rel=.icon' src pages`.

### 3. Logo da plataforma no carregamento inicial

`src/components/loading/InitialLoading.js:46` (alterado): o `src` passa a ser `PLATFORM_LOGO_SRC`, importado de `src/branding/platform`. O `alt`, a classe e a caixa não mudam.

### 4. Arte nova

`public/images/favicon.png` e `public/images/logo192.png` (alterados), os dois com o mesmo arquivo do client:

```bash
git -C ~/workspace/sgrande-delivery/delivery-client show origin/master:public/images/favicon.png >| public/images/favicon.png
cp public/images/favicon.png public/images/logo192.png
sha1sum public/images/favicon.png public/images/logo192.png   # os dois: fcf298e9537042b3f320c8bf8d372a1903208bb2
```

O `logo192.png` do client é byte a byte o `favicon.png` de lá (`556fe498`: *"`favicon.png` e `logo192.png` são byte a byte iguais"*). Os outros arquivos de `public/images/` não são tocados (fora de escopo).

## Testes

Este repo não tem suíte automatizada. Roteiro na worktree da `master`, com `yarn install` próprio (o `node_modules` do checkout principal é da v2):

- `npx tsc --noEmit` sem erros.
- `npx eslint src pages --ext .ts,.tsx` sem erro novo em relação à `origin/master`.
- `NEXT_PUBLIC_API=http://127.0.0.1:8095/api/client/ NEXT_PUBLIC_RESTAURANT_ID=1 NEXT_PUBLIC_RESTAURANT_UUID=38691b7e-6dbe-46e6-97a0-971147ac02ad npx next build` concluindo as 6 rotas. Antes de abrir o navegador, conferir que nada aponta para a produção: `grep -r "api.sgrande.delivery" .next/static` vazio.
- **API local:** `docker start redis-indoor-22 delivery-api-app-1 delivery-api-nginx-1` (porta 8095). Se der 500 de Redis, reconectar o alias, como está na memória do harness.
- **Variar a marca sem mexer no banco compartilhado.** O `_document` lê `/apps` **no servidor**, e o `page.route` do Playwright não intercepta isso. Use um proxy HTTP local, um script de `node` em `/tmp`, entre o app e a API: ele repassa tudo e, em `/apps/`, devolve um JSON controlado (`logo_url` preenchido, `logo_url: null`, 404 `app_not_found`) e aponta `NEXT_PUBLIC_API` para ele. Foi o que a review da #116 usou. Sem `NEXT_PUBLIC_APP_ID`, o `fetchApp` nem chama.
- **Casos, cada um com `next start` e `curl -s http://localhost:<porta>/ | grep -o '<link rel="icon"[^>]*>'`:**
  1. `NEXT_PUBLIC_APP_ID` + proxy devolvendo `logo_url` → exatamente **um** `<link rel="icon">`, com o `logo_url` do app.
  2. Sem `NEXT_PUBLIC_APP_ID` → o `href` é o `image.imageUrl` do restaurante 1.
  3. Proxy devolvendo `logo_url: null` → o `href` é o logo do restaurante.
  4. Restaurante sem logo: proxy reescrevendo também `/restaurants` com `image: null`, mais o app sem logo → o `href` é `/images/favicon.png`, e `curl -s localhost:<porta>/images/favicon.png | sha1sum` dá `fcf298e9…`.
  5. Repetir o caso 1 em `/menu` (que é `getServerSideProps`) e em `/board?session=88d619b7-d94f-445c-9d3d-cd6dbc30fa1f`.
- **Carregamento inicial:** print de `/` durante o `InitialLoading`, antes e depois, mostrando a arte nova no mesmo tamanho. Se ele passar rápido demais, segurar o `/restaurants` no proxy por alguns segundos.

## Critérios de aceitação

- [ ] O HTML de `/`, `/menu` e `/board` tem exatamente um `<link rel="icon">`.
- [ ] Com app de logo próprio, o `href` é o `logo_url` do app. Sem `NEXT_PUBLIC_APP_ID`, ou com app sem logo, é o `image.imageUrl` do restaurante. Sem logo nos dois, é `/images/favicon.png`.
- [ ] `public/images/favicon.png` e `public/images/logo192.png` têm sha1 `fcf298e9537042b3f320c8bf8d372a1903208bb2`.
- [ ] O carregamento inicial mostra a arte nova, na mesma caixa de 100px (print antes e depois).
- [ ] `git grep -n "images/favicon.png\|images/logo192.png" -- src pages` só encontra `src/branding/platform.ts`.
- [ ] Com o proxy devolvendo 404 ou 500 em `/apps/`, a página renderiza com o logo do restaurante no favicon, sem 500.
- [ ] O manifest (`pages/_document.tsx:155-173`) não mudou.
- [ ] `npx tsc --noEmit` sem erros.
- [ ] `npx next build` concluindo as 6 rotas com as vars de restaurante injetadas.

## Fora de escopo

- Ícone composto, `apple-touch-icon` e manifest na `master` (decisão pendente 2 da spec).
- As imagens órfãs de `public/images/` (`logo192g.png`, `facebook_icon.png`, `google_icon.png`, `picpay_icon.png`, `mark_map.png`, `play_store.png` e `playstore.png`), que a `master` mantém (CLAUDE.md, "não modernizar a v1").
- `restaurants.favicon` (RN-10).
- O texto "SGrande Delivery" e o resto do `InitialLoading`.
- Tudo da `feat/indoor-v2`, que fica para as tasks #148 e #149.

## Branch

`task/147-app-favicon-branding`, cortada de `origin/master` (`3775651`) em 2026-12-11, numa worktree em `.claude/worktrees/task-147-app-favicon-branding` (execução em paralelo com a #148).

## Implementação

**Concluída em:** 2026-12-11

### Camadas tocadas

- `src/branding/platform.ts` (novo): `PLATFORM_FAVICON_SRC` e `PLATFORM_LOGO_SRC`.
- `pages/_document.tsx`: prop `faviconUrl` (`branding.logoUrl ?? PLATFORM_FAVICON_SRC`) e um único `<link rel="icon" href={faviconUrl} />`. Manifest intacto.
- `src/components/loading/InitialLoading.js`: `src={PLATFORM_LOGO_SRC}`.
- `public/images/favicon.png` e `logo192.png`: cópia byte a byte do client, sha1 `fcf298e9537042b3f320c8bf8d372a1903208bb2` nos dois.

### Contratos consumidos

- `GET /restaurants` (`image.imageUrl`) e `GET /apps/{id}` (`logo_url`), via `createBranding` já existente. Nenhum contrato novo.

### Variáveis de ambiente novas

- Nenhuma.

### Decisões que tomei por conta própria

- Docblock de `platform.ts` escrito sem referência a RN/issue, só origem da arte e motivo de ser constante.

### Como testar

1. `NEXT_PUBLIC_API` apontando para um proxy local, `next build` e `next start`, e `curl -s localhost:<porta>/ | grep -o '<link rel="icon"[^>]*>'`.

Resultados (proxy em node entre o app e a API local; `grep api.sgrande.delivery .next/static` vazio):
- App com `logo_url`: `/`, `/menu` e `/board?session=...` com um único `<link rel="icon">` com o logo do app.
- Sem `NEXT_PUBLIC_APP_ID`, app com `logo_url: null`, app 404 e app 500: href é o `image.imageUrl` do restaurante 1, sem 500.
- App sem logo e `/restaurants` com `image: null`: href `/images/favicon.png`; `curl /images/favicon.png | sha1sum` dá `fcf298e9…`.
- Carregamento inicial (`/`, `/restaurants` segurado 4 s no proxy): img com `src=/images/logo192.png`, 100×100, arte nova. Print em `~/workspace/sgrande-delivery/.qa-evidence/146-indoor-app-favicon/147/carregamento-depois.png`; arte antiga em `logo192-antes.png` (mesmo arquivo, 192×192 natural).
- `tsc` sem erros; `eslint` 0 erros e 2 warnings pré-existentes (`use-board-socket.ts`, `use-client-socket.ts`); `next build` concluiu as rotas nos 6 ciclos de build.

### O que NÃO foi verificado

- Troca de favicon na aba em navegador real (cache de favicon do navegador).
- Print "antes" do carregamento renderizado pela app antiga; só o arquivo antigo foi guardado.

### Correções aplicadas em review

Nenhuma. O diff não tinha violação pontual a corrigir.

## Follow-ups identificados em review

- **`/board` e `/cart` congelam o favicon no build.** As duas páginas são estáticas puras (`○` na tabela do `next build`, sem `getStaticProps` nem `revalidate`), e o `_document` só roda para elas no build. Medido na review: com a página já servida pelo `next start`, trocar a resposta de `/apps/` muda o favicon de `/menu` na requisição seguinte, mas `/board?session=…` continua com o logo do build. Depois de uma troca de logo no painel, quem recarrega direto em `/board` ou `/cart` vê o logo antigo até o próximo deploy. O fluxo do QR entra por `/` (ISR de 60 s) e a navegação no cliente mantém o `<head>`, então o caso é o recarregamento direto. O `theme-color` tem o mesmo comportamento desde a #116, e o `manifest.json` também. A RN-08 da spec ("nunca no build") e o "Quando o favicon atualiza" do `plan.md` não falam dessas duas rotas. Saída: corrigir o texto da spec e do plan para a `master`, ou abrir uma task que mude o modo de renderização das duas páginas, o que fica fora desta.
- **Critério da spec sem dono na `master`: "com `/restaurants` também fora, o favicon é o da plataforma, e nenhuma página responde 500".** O `getInitialProps` do `_document` (`pages/_document.tsx:149-152`) não trata falha do `/restaurants` desde antes da #116, e a home também o lê no `getStaticProps`. A task 147 não assumiu esse critério, e a spec o lista sem dizer a branch. Saída: limitar o critério à v2 na spec, ou abrir uma task na `master`.

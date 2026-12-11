'use client';

import React from 'react';
import { styled } from '@mui/material/styles';
import { PLATFORM_PRODUCT_NAME } from '@/branding/platform';
import { appOfflineMetrics, fontFamilies, overlayMediaQuery, pxToRem } from '@/theme';
import AppOfflineLogo from './AppOfflineLogo';
import AppOfflineStatus from './AppOfflineStatus';

const TITLE_SUFFIX = 'está temporariamente fora do ar';
const FALLBACK_TITLE = 'Estamos temporariamente fora do ar';
const BODY = 'Não estamos recebendo pedidos pelo app no momento. Chame o garçom para pedir ou fechar a conta.';
const POWERED_BY = `powered by ${PLATFORM_PRODUCT_NAME}`;
const DESKTOP_MEDIA_QUERY = `@media ${overlayMediaQuery}`;

export interface AppOfflineProps {
  title: string | null;
  logoUrl: string | null;
}

// A raiz mede o `body` (`100%`) e é quem rola se a tela for mais baixa que o conteúdo — o
// `global.css` deixa `html` e `body` em `overflow: hidden`.
const Root = styled('main')(({ theme }) => ({
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  blockSize: '100%',
  overflowY: 'auto',
  backgroundColor: theme.vars.palette.surface.page,
  color: theme.vars.palette.surface.ink,
  fontFamily: fontFamilies.text,
}));

// `margin: auto` centra nos dois eixos **sem** perder o topo quando o conteúdo passa da altura —
// `justify-content: center` num container rolável recorta o começo.
const Content = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  margin: 'auto',
  gap: appOfflineMetrics.gap,
  paddingBlock: appOfflineMetrics.paddingBlock,
  paddingInline: appOfflineMetrics.paddingInline,
  textAlign: 'center',
  [DESKTOP_MEDIA_QUERY]: {
    gap: appOfflineMetrics.desktop.gap,
    padding: appOfflineMetrics.desktop.padding,
  },
});

const Title = styled('h1')(({ theme }) => ({
  margin: 0,
  fontFamily: fontFamilies.display,
  fontSize: pxToRem(appOfflineMetrics.titleFontSize),
  fontWeight: appOfflineMetrics.titleFontWeight,
  lineHeight: appOfflineMetrics.titleLineHeight,
  // o nome do tenant varia, e um `<br>` fixo erraria; o balanceamento evita a palavra sozinha na última linha
  textWrap: 'balance',
  color: theme.vars.palette.surface.ink,
  [DESKTOP_MEDIA_QUERY]: {
    fontSize: pxToRem(appOfflineMetrics.desktop.titleFontSize),
  },
}));

const Body = styled('p')(({ theme }) => ({
  margin: 0,
  maxInlineSize: appOfflineMetrics.bodyMaxInlineSize,
  fontSize: pxToRem(appOfflineMetrics.bodyFontSize),
  lineHeight: appOfflineMetrics.bodyLineHeight,
  // equilibra as linhas: sem isso a última fica com uma palavra só ("conta.") no degrau de 1024
  textWrap: 'balance',
  color: theme.vars.palette.surface.muted,
  [DESKTOP_MEDIA_QUERY]: {
    maxInlineSize: appOfflineMetrics.desktop.bodyMaxInlineSize,
    fontSize: pxToRem(appOfflineMetrics.desktop.bodyFontSize),
  },
}));

const Footer = styled('div')(({ theme }) => ({
  position: 'absolute',
  insetBlockEnd: appOfflineMetrics.footer.insetBlockEnd,
  insetInline: 0,
  textAlign: 'center',
  fontSize: pxToRem(appOfflineMetrics.footer.fontSize),
  color: theme.vars.palette.surface.muted,
  [DESKTOP_MEDIA_QUERY]: {
    fontSize: pxToRem(appOfflineMetrics.desktop.footerFontSize),
  },
}));

/**
 * A tela de fora do ar (RF-02): o `AppOfflineGate` a monta no lugar do app inteiro quando o app
 * responde `online: false`. A API continua devolvendo 200 com a identidade completa, e é por isso
 * que ela tem a marca. Ela não lê o branding: o portão passa `title` e `logoUrl`. O estado vale a
 * cada carregamento e na volta da conexão, quando o `/apps` é relido.
 *
 * O título deixa quebrar onde couber — a fonte quebra depois de `está`, mas o nome do tenant varia e
 * um `<br>` fixo erraria em todos os outros. O `title` vem do branding, que já cai de `app.title` para
 * `restaurant.name`; a frase impessoal só aparece sem os dois. Não há botão: quem pede é o garçom, e
 * o `powered by` é a plataforma, não o tenant.
 */
const AppOffline: React.FC<AppOfflineProps> = ({ title, logoUrl }) => {
  return (
    <Root>
      <Content>
        <AppOfflineLogo logoUrl={logoUrl} />
        <AppOfflineStatus />
        <Title>{title ? `${title} ${TITLE_SUFFIX}` : FALLBACK_TITLE}</Title>
        <Body>{BODY}</Body>
      </Content>
      <Footer>{POWERED_BY}</Footer>
    </Root>
  );
};

export default AppOffline;

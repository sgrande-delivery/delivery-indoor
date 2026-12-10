'use client';

import React, { createContext, PropsWithChildren, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { styled } from '@mui/material/styles';
import AppTestingNotice from '@/components/app-testing/AppTestingNotice';
import CartColumn from '@/components/cart/dock/CartColumn';
import { isCartDockRoute } from '@/components/cart/dock/cart-dock-routes';
import TabletCartDock from '@/components/cart/dock/TabletCartDock';
import OfflineBanner from '@/components/offline/OfflineBanner';
import ConnectedWaiterCallButton from '@/components/waiter/ConnectedWaiterCallButton';
import { useBranding } from '@/hooks/use-branding';
import { useBoardSession } from '@/providers/board-session';
import { appShellMetrics, cartBarBlockSize, CHROME_BOTTOM_INSET_VAR } from '@/theme';
import ShellCartBar from './ShellCartBar';
import ShellNav from './ShellNav';
import { tabletLandscapeMediaQuery, tabletPortraitShellMediaQuery, tabletShellMediaQuery } from './shell-metrics';
import { hidesPhoneNav, resolveActiveTab, shellTabsFor } from './shell-tabs';
import TableTopBar, { TableTopBarTable } from './TableTopBar';

/**
 * A moldura que toda rota recebe: no celular, a navegação inferior; no tablet, a `TableTopBar` fixa.
 * O formato é escolhido por CSS (`tabletShellMediaQuery`), e não por hook de media query: os dois cromos
 * estão no HTML do servidor e o inativo fica em `display: none`, então não há remontagem na hidratação.
 *
 * Contrato com as telas:
 * - O documento nunca rola, e a região de conteúdo (`<main>`) tem altura definida e **não tem padding**,
 *   exceto a reserva da barra da sacola (`cartBarBlockSize`), que só vale nas rotas do cardápio do celular.
 * - A tela que precisa de partes fixas (duas colunas no tablet deitado, rodapé fixo) preenche a região
 *   com `blockSize: 100%` e rola por dentro.
 * - Quem observa rolagem nessas telas passa o próprio container, em vez de `useAppScroller()`.
 */

const Root = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  blockSize: '100dvh',
  backgroundColor: theme.vars.palette.surface.page,
}));

const TopBarSlot = styled('div')({
  display: 'none',
  flexShrink: 0,
  [`@media ${tabletShellMediaQuery}`]: {
    display: 'block',
  },
});

const Frame = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minBlockSize: 0,
  inlineSize: '100%',
  maxInlineSize: appShellMetrics.maxInlineSize,
  marginInline: 'auto',
  [`@media ${tabletShellMediaQuery}`]: {
    maxInlineSize: 'none',
  },
});

// A região de conteúdo e, em paisagem, a coluna da sacola lado a lado: as duas rolam por dentro e nenhuma mede a outra.
const Workspace = styled('div')({
  display: 'flex',
  flex: 1,
  minBlockSize: 0,
});

const CartColumnSlot = styled('div')({
  display: 'none',
  flexShrink: 0,
  [`@media ${tabletLandscapeMediaQuery}`]: {
    display: 'flex',
  },
});

const TabletCartBarSlot = styled('div')({
  display: 'none',
  flexShrink: 0,
  [`@media ${tabletPortraitShellMediaQuery}`]: {
    display: 'block',
  },
});

const Scroller = styled('main')({
  flex: 1,
  minInlineSize: 0,
  minBlockSize: 0,
  overflowY: 'auto',
  paddingBlockEnd: cartBarBlockSize,
  scrollbarWidth: 'none',
  msOverflowStyle: 'none',
  '&::-webkit-scrollbar': {
    display: 'none',
  },
});

interface ChromeBlockProps {
  isHidden: boolean;
}

const ChromeBlock = styled('div', {
  shouldForwardProp: prop => prop !== 'isHidden',
})<ChromeBlockProps>(({ isHidden }) => ({
  position: 'relative',
  display: isHidden ? 'none' : 'block',
  flexShrink: 0,
  [`@media ${tabletShellMediaQuery}`]: {
    display: 'none',
  },
}));

const ScrollerContext = createContext<React.RefObject<HTMLElement | null> | null>(null);

export function useAppScroller(): React.RefObject<HTMLElement | null> {
  const ref = useContext(ScrollerContext);

  if (!ref) {
    throw new Error('useAppScroller precisa estar dentro do AppShell');
  }

  return ref;
}

const tabletTabs = shellTabsFor('tablet');

const AppShell: React.FC<PropsWithChildren> = ({ children }) => {
  const pathname = usePathname();
  const session = useBoardSession();
  const branding = useBranding();
  const scrollerRef = useRef<HTMLElement>(null);
  const [chromeBlock, setChromeBlock] = useState<HTMLDivElement | null>(null);
  const scrollerValue = useMemo(() => scrollerRef, []);

  const showChrome = session.hasTable || session.isLoading;
  const showsCartDock = showChrome && isCartDockRoute(pathname);

  let table: TableTopBarTable = { kind: 'none' };

  if (session.status === 'ready') {
    const { board, is_board_paid: isPaid } = session.movement;

    table = { kind: 'ready', label: isPaid ? `Mesa ${board.number} · paga` : `Mesa ${board.number}`, isPaid };
  } else if (session.status === 'loading') {
    table = { kind: 'loading' };
  } else if (session.status === 'error') {
    table = { kind: 'unavailable' };
  }

  const brand = {
    name: branding?.title ?? null,
    logoUrl: branding?.logoThumbUrl ?? null,
    isLoading: branding === null,
  };

  // O cromo inferior em `display: none` (tablet, "sem mesa", sacola e pagamento do celular) mede 0, e o toast desce
  // até a safe area. `max()`, e não soma: com a navegação visível, a medida já carrega a safe area.
  useEffect(() => {
    if (!chromeBlock) {
      return undefined;
    }

    const root = document.documentElement;
    const block = chromeBlock;

    function publish(): void {
      root.style.setProperty(
        CHROME_BOTTOM_INSET_VAR,
        `max(${block.getBoundingClientRect().height}px, env(safe-area-inset-bottom))`
      );
    }

    publish();

    const observer = new ResizeObserver(publish);

    observer.observe(block, { box: 'border-box' });

    return () => {
      observer.disconnect();
      root.style.removeProperty(CHROME_BOTTOM_INSET_VAR);
    };
  }, [chromeBlock]);

  return (
    <ScrollerContext.Provider value={scrollerValue}>
      <Root>
        <TopBarSlot>
          <TableTopBar
            brand={brand}
            table={table}
            tabs={tabletTabs}
            activeTab={resolveActiveTab(pathname, 'tablet')}
            action={<ConnectedWaiterCallButton collapsible />}
          />
        </TopBarSlot>
        <AppTestingNotice />
        <OfflineBanner />
        <Frame>
          <Workspace>
            <Scroller ref={scrollerRef}>{children}</Scroller>
            {showsCartDock && (
              <CartColumnSlot>
                <CartColumn />
              </CartColumnSlot>
            )}
          </Workspace>
          {showsCartDock && (
            <TabletCartBarSlot>
              <TabletCartDock />
            </TabletCartBarSlot>
          )}
          <ChromeBlock ref={setChromeBlock} isHidden={!showChrome || hidesPhoneNav(pathname)}>
            {showsCartDock && <ShellCartBar />}
            {showChrome && !hidesPhoneNav(pathname) && <ShellNav activeTab={resolveActiveTab(pathname, 'phone')} />}
          </ChromeBlock>
        </Frame>
      </Root>
    </ScrollerContext.Provider>
  );
};

export default AppShell;

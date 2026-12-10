'use client';

import React, { useLayoutEffect, useRef } from 'react';
import Link from 'next/link';
import { keyframes } from '@emotion/react';
import { styled } from '@mui/material/styles';
import CartBar from '@/components/cart/CartBar';
import { VisuallyHidden } from '@/components/ui';
import { CART_ROUTE } from '@/routes/app-routes';
import { CART_BAR_BLOCK_SIZE_VAR, cartBarMetrics } from '@/theme';
import { useCartBar } from './use-cart-bar';

const rise = keyframes({
  from: { transform: `translateY(${cartBarMetrics.riseOffset}px)`, opacity: 0 },
  to: { transform: 'translateY(0)', opacity: 1 },
});

// Ancorado no `ChromeBlock` (`position: relative`): `inset-block-end: 100%` o põe imediatamente acima
// da navegação, **sobre** o conteúdo, sem tirar altura do bloco.
const Wrapper = styled('div')({
  position: 'absolute',
  insetBlockEnd: '100%',
  insetInline: 0,
  paddingInline: cartBarMetrics.wrapperPaddingInline,
  paddingBlockEnd: cartBarMetrics.wrapperPaddingBlockEnd,
  animation: `${rise} ${cartBarMetrics.riseDurationMs}ms ${cartBarMetrics.riseEasing} both`,
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
  },
});

/**
 * A barra da sacola ligada ao estado. O embrulho é dono da entrada (`rise`).
 *
 * A região `aria-live` fica montada em toda rota do cardápio, inclusive sem barra, **fora** do
 * condicional: leitor de tela só anuncia mudança de texto dentro de uma região que já estava no DOM, e
 * uma região que nasce junto com o texto fica muda, o que calaria justamente o 0 → 1. O `aria-label`
 * da barra muda com a quantidade, mas `aria-label` que muda sozinho não é anunciado.
 */
const ShellCartBar: React.FC = () => {
  const { summary, pulseKey } = useCartBar();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const isMounted = summary !== null;

  // Publica a altura da barra para quem reserva rolagem (`Scroller`) e para quem se posiciona acima do
  // cromo (`chromeBottomInset`). A propriedade sai no cleanup: barra que some deixando a variável
  // valendo empurraria o toast e manteria a reserva de rolagem. É efeito de layout porque a navegação
  // do Next é transição: com `useEffect`, a tela que preenche o `<main>` (conta, sacola) pinta um quadro
  // com a reserva da rota anterior.
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;

    if (!isMounted || !wrapper) {
      return undefined;
    }

    const root = document.documentElement;
    const block = wrapper;

    function publish(): void {
      root.style.setProperty(CART_BAR_BLOCK_SIZE_VAR, `${block.getBoundingClientRect().height}px`);
    }

    publish();

    const observer = new ResizeObserver(publish);

    observer.observe(block, { box: 'border-box' });

    return () => {
      observer.disconnect();
      root.style.removeProperty(CART_BAR_BLOCK_SIZE_VAR);
    };
  }, [isMounted]);

  return (
    <React.Fragment>
      {summary !== null && (
        <Wrapper ref={wrapperRef}>
          <CartBar summary={summary} href={CART_ROUTE} linkComponent={Link} pulseKey={pulseKey} />
        </Wrapper>
      )}
      <VisuallyHidden role="status" aria-live="polite">
        {summary?.announcement ?? ''}
      </VisuallyHidden>
    </React.Fragment>
  );
};

export default ShellCartBar;

'use client';

import useMediaQuery from '@mui/material/useMediaQuery';
import { tabletLandscapeMediaQuery, tabletShellMediaQuery } from '@/components/shell/shell-metrics';

export interface PaymentPlacementFlags {
  /** Fora do shell de tablet: a página do celular. */
  isPhone: boolean;
  /** Tablet em pé: a folha sobre a conta. */
  isSheet: boolean;
  /** Tablet deitado: a coluna da conta. */
  isColumn: boolean;
}

/**
 * Só para quem monta portal ou dispara leitura: o que fica no fluxo é escondido por CSS, para o primeiro paint no tablet
 * não piscar a forma do celular. O corte é o orientacional do shell, o mesmo que decide onde mora a coluna da conta.
 */
export function usePaymentPlacement(): PaymentPlacementFlags {
  const isTabletShell = useMediaQuery(tabletShellMediaQuery);
  const isLandscape = useMediaQuery(tabletLandscapeMediaQuery);

  return { isPhone: !isTabletShell, isSheet: isTabletShell && !isLandscape, isColumn: isLandscape };
}

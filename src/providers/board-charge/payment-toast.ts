'use client';

import { useCallback, useEffect, useLayoutEffect, useSyncExternalStore } from 'react';
import type React from 'react';
import { useToast, type ToastMessageOptions } from '@/components/ui';
import { useRestoredToastAnchor } from '@/providers/connectivity/ConnectivityProvider';

type AnchorRef = React.RefObject<HTMLElement>;

const ANNOUNCE_DELAY_MS = 50;
const ANNOUNCE_HOLD_MS = 6000;

// Layout effect: o pé entra no registro dentro do commit em que aparece, e o `setTimeout(0)` que vem depois dele já o encontra.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// O toast do DS sobe da âncora e não da borda do viewport, onde cobriria o CTA ou as ações do pé. Mais de um pé pode
// estar montado (a página do celular fica escondida no tablet), e só o que tem caixa na tela vale.
const anchors = new Set<AnchorRef>();

/**
 * Registra o pé do pagamento enquanto ele está montado, nas duas listas: a daqui, dos toasts do fluxo, e a do
 * `ConnectivityProvider`, de onde sobe o "conexão restabelecida".
 */
export function usePaymentToastAnchor(anchorRef: AnchorRef): void {
  useRestoredToastAnchor(anchorRef);

  useIsomorphicLayoutEffect(() => {
    anchors.add(anchorRef);

    return () => {
      anchors.delete(anchorRef);
    };
  }, [anchorRef]);
}

function resolvePaymentToastAnchor(): AnchorRef | undefined {
  return Array.from(anchors).find(anchorRef => (anchorRef.current?.getClientRects().length ?? 0) > 0);
}

// Sob um `Modal` o viewport do toast é irmão do portal e o MUI o marca `aria-hidden`: o leitor de tela não o ouve. Nas
// colocações modais a mensagem é espelhada numa região viva de dentro do diálogo.
let announcement = '';
let announcementGeneration = 0;
const announcementListeners = new Set<() => void>();

function setAnnouncement(message: string): void {
  announcement = message;
  announcementListeners.forEach(listener => listener());
}

// Cada anúncio ou limpeza abre uma geração, e os timers do anterior conferem a sua antes de escrever: o texto velho não
// aparece por cima do que veio depois, nem fica na região viva depois do `dismiss`.
function announce(message: string): void {
  announcementGeneration += 1;

  const generation = announcementGeneration;

  setAnnouncement('');
  setTimeout(() => {
    if (generation === announcementGeneration) {
      setAnnouncement(message);
    }
  }, ANNOUNCE_DELAY_MS);
  setTimeout(() => {
    if (generation === announcementGeneration) {
      setAnnouncement('');
    }
  }, ANNOUNCE_HOLD_MS);
}

function clearAnnouncement(): void {
  announcementGeneration += 1;
  setAnnouncement('');
}

function subscribeToAnnouncement(listener: () => void): () => void {
  announcementListeners.add(listener);

  return () => {
    announcementListeners.delete(listener);
  };
}

export function usePaymentAnnouncement(): string {
  return useSyncExternalStore(
    subscribeToAnnouncement,
    () => announcement,
    () => ''
  );
}

export interface PaymentToast {
  show: (options: ToastMessageOptions) => void;
  /** Para o toast que sai junto de encerrar a tentativa: o pé muda nesse commit, e a âncora só vale depois dele. */
  showAfterRender: (options: ToastMessageOptions) => void;
  /** Fecha o toast no ar: o da fase que acabou não deve cobrir o pé da fase nova. */
  dismiss: () => void;
}

/** O toast do fluxo de pagamento: sobe do pé que está na tela e é espelhado para o leitor de tela. */
export function usePaymentToast(): PaymentToast {
  const toast = useToast();

  const show = useCallback(
    (options: ToastMessageOptions) => {
      toast.show({ ...options, anchorRef: resolvePaymentToastAnchor() });
      announce(options.message);
    },
    [toast]
  );

  const showAfterRender = useCallback(
    (options: ToastMessageOptions) => {
      setTimeout(() => show(options), 0);
    },
    [show]
  );

  const dismiss = useCallback(() => {
    toast.dismiss();
    clearAnnouncement();
  }, [toast]);

  return { show, showAfterRender, dismiss };
}

'use client';

import { useCallback } from 'react';
import type { ToastMessageOptions } from '@/components/ui';

const COPIED_MESSAGE = 'Código Pix copiado.';
const COPY_FAILED_MESSAGE = 'Não foi possível copiar. Selecione o código na tela e copie à mão.';
const OFFSCREEN = '-9999px';
const DIALOG_SELECTOR = '[role="dialog"]';

/**
 * O `textarea` de reserva: `navigator.clipboard` não existe em `http://` de rede local nem em webview antigo. Ele entra no
 * diálogo de quem copiou: fora dele, o foco preso do `Modal` o recusaria e a seleção falharia.
 */
function copyWithSelection(text: string, origin: HTMLElement | null): boolean {
  const container = origin?.closest<HTMLElement>(DIALOG_SELECTOR) ?? document.body;
  const field = document.createElement('textarea');

  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.insetBlockStart = OFFSCREEN;
  container.appendChild(field);
  field.select();

  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    container.removeChild(field);
    origin?.focus();
  }
}

async function writeToClipboard(text: string, origin: HTMLElement | null): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);

      return true;
    } catch {
      return copyWithSelection(text, origin);
    }
  }

  return copyWithSelection(text, origin);
}

/** Copia o texto e confirma com o toast que `notify` mostra: sem confirmação o cliente copia duas vezes. */
export function useCopyToClipboard(
  notify: (options: ToastMessageOptions) => void
): (text: string, origin?: HTMLElement | null) => Promise<boolean> {
  return useCallback(
    async (text: string, origin: HTMLElement | null = null) => {
      const isCopied = await writeToClipboard(text, origin);

      notify(
        isCopied ? { message: COPIED_MESSAGE, variant: 'success' } : { message: COPY_FAILED_MESSAGE, variant: 'error' }
      );

      return isCopied;
    },
    [notify]
  );
}

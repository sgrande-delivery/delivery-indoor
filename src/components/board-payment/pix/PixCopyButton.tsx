'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui';
import type { ButtonSize, ButtonVariant } from '@/components/ui';
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard';
import { usePaymentToast } from '@/providers/board-charge/payment-toast';
import PixCopyCode from './PixCopyCode';

export interface PixCopyButtonProps {
  code: string;
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  /**
   * Com ele, o campo do código é de quem chama, que o monta onde o pé comporta (fora de uma linha de botões). Sem ele, o
   * campo aparece acima do botão.
   */
  onCopyResult?: (isCopied: boolean) => void;
}

/** Copia o `pix.copy_paste` e confirma com toast. Se o aparelho recusar a cópia, o código aparece num campo para copiar à mão. */
const PixCopyButton: React.FC<PixCopyButtonProps> = ({
  code,
  label,
  variant = 'primary',
  size = 'lg',
  fullWidth,
  onCopyResult,
}) => {
  const { show } = usePaymentToast();
  const copy = useCopyToClipboard(show);
  const [isFailed, setIsFailed] = useState(false);

  async function handleClick(event: React.MouseEvent<HTMLElement>): Promise<void> {
    const isCopied = await copy(code, event.currentTarget);

    if (onCopyResult === undefined) {
      setIsFailed(!isCopied);
    } else {
      onCopyResult(isCopied);
    }
  }

  return (
    <>
      {isFailed && onCopyResult === undefined && <PixCopyCode code={code} />}
      <Button
        variant={variant}
        size={size}
        fullWidth={fullWidth}
        startIcon="content_copy"
        onClick={event => void handleClick(event)}
      >
        {label}
      </Button>
    </>
  );
};

export default PixCopyButton;

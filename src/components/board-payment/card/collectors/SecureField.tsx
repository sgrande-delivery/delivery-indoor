'use client';

import React, { useEffect, useRef } from 'react';
import { styled } from '@mui/material/styles';
import FieldShell, { ERROR_ICON, FieldIcon } from '@/components/ui/Field';
import { fontFamilies, inputMetrics, interactionOpacities, pxToRem } from '@/theme';

export const SECURE_FIELD_PLACEHOLDER_VAR = '--secure-field-placeholder';

export interface SecureFieldProps {
  label: string;
  containerId: string;
  error?: string;
  disabled?: boolean;
}

interface ControlProps {
  hasError: boolean;
  isDisabled: boolean;
}

const Control = styled('div', {
  shouldForwardProp: prop => prop !== 'hasError' && prop !== 'isDisabled',
})<ControlProps>(({ theme, hasError, isDisabled }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: inputMetrics.iconGap,
  width: '100%',
  minHeight: inputMetrics.height,
  boxSizing: 'border-box',
  paddingInline: inputMetrics.paddingInline,
  borderRadius: inputMetrics.radius,
  border: `${inputMetrics.borderWidth}px solid ${hasError ? theme.vars.palette.error.main : 'transparent'}`,
  backgroundColor: hasError ? theme.vars.palette.surface.card : theme.vars.palette.surface.field,
  color: isDisabled ? theme.vars.palette.surface.muted : theme.vars.palette.surface.ink,
  fontFamily: fontFamilies.text,
  fontSize: pxToRem(inputMetrics.fontSize),
  fontWeight: inputMetrics.fontWeight,
  lineHeight: inputMetrics.lineHeight,
  opacity: isDisabled ? interactionOpacities.disabled : 1,
  transition: theme.transitions.create(['background-color', 'border-color', 'color']),
  [SECURE_FIELD_PLACEHOLDER_VAR]: theme.vars.palette.surface.muted,
  '&:focus-within': {
    backgroundColor: theme.vars.palette.surface.card,
    borderColor: hasError ? theme.vars.palette.error.main : theme.vars.palette.primary.main,
  },
}));

// A altura é em px e não `100%`: o iframe do provedor não mede o conteúdo e, sem altura declarada no container, cai nos
// 150px do default do CSS.
const Container = styled('div')({
  flex: 1,
  minWidth: 0,
  height: inputMetrics.height - inputMetrics.borderWidth * 2,
  '& iframe': {
    display: 'block',
    width: '100%',
    height: '100%',
    border: 0,
  },
});

/** O hospedeiro do iframe do provedor: o que o cliente digita aqui nunca chega ao JavaScript do app. */
const SecureField: React.FC<SecureFieldProps> = ({ label, containerId, error, disabled = false }) => {
  const controlRef = useRef<HTMLDivElement>(null);
  const hasError = error !== undefined;

  useEffect(() => {
    controlRef.current?.toggleAttribute('inert', disabled);
  }, [disabled]);

  return (
    <FieldShell controlId={containerId} isControlLabelable={false} label={label} helperText={error} hasError={hasError}>
      <Control ref={controlRef} hasError={hasError} isDisabled={disabled}>
        <Container id={containerId} />
        {hasError && <FieldIcon name={ERROR_ICON} placement="end" hasError />}
      </Control>
    </FieldShell>
  );
};

export default SecureField;

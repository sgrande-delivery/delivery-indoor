'use client';

import React from 'react';
import { styled, Typography } from '@mui/material';
import { BrandColor, componentRadii, contrastRatio, DEFAULT_PRIMARY_COLOR, DEFAULT_SECONDARY_COLOR } from 'src/theme';
import { Branding, BrandingSource, createBranding, defaultBranding } from 'src/branding/branding';
import { Button } from 'src/components/ui';
import { useApp } from 'src/hooks/use-app';
import { useBranding } from 'src/hooks/use-branding';
import { useRestaurant } from 'src/hooks/use-restaurant';
import ColorSwatch from './ColorSwatch';

interface BrandColorRowProps {
  name: string;
  color: BrandColor;
  source: BrandingSource;
  showCssButton?: boolean;
}

const Container = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(3),
  width: '100%',
}));

const Row = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(1),
}));

const Sources = styled('div')(({ theme }) => ({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing(0.5),
}));

const Swatches = styled('div')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing(2),
}));

const Samples = styled('div')(({ theme }) => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: theme.spacing(2),
}));

const Sample = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 52,
  paddingInline: 24,
  borderRadius: componentRadii.button,
  width: 'fit-content',
});

const sourceLabels: Record<BrandingSource, string> = {
  app: 'app',
  restaurant: 'restaurante',
  default: 'default do design',
};

function formatRatio(ratio: number): string {
  return `${ratio.toFixed(2)}:1`;
}

function formatPair(primaryColor?: string | null, secondaryColor?: string | null): string {
  return `${primaryColor ?? 'ausente'} e ${secondaryColor ?? 'ausente'}`;
}

function formatSourcePair(branding: Branding, source: BrandingSource): string {
  const { palette, paletteSource } = branding;

  return formatPair(
    paletteSource.primary === source ? palette.primary.main : null,
    paletteSource.secondary === source ? palette.secondary.main : null
  ).replaceAll('ausente', 'ausente ou inválida');
}

const BrandColorRow: React.FC<BrandColorRowProps> = ({ name, color, source, showCssButton }) => {
  return (
    <Row>
      <Typography variant="h3">{name}</Typography>
      <Typography variant="body2" color="text.secondary">
        origem em uso: {sourceLabels[source]}
      </Typography>
      <Swatches>
        <ColorSwatch name="main" value={color.main} />
        <ColorSwatch name="light" value={color.light} />
        <ColorSwatch name="dark" value={color.dark} />
        <ColorSwatch
          name="contrastText"
          value={color.contrastText}
          caption={formatRatio(contrastRatio(color.main, color.contrastText))}
        />
      </Swatches>
      <Samples>
        <Sample style={{ backgroundColor: color.main, color: color.contrastText }}>
          <Typography variant="button">Finalizar pedido</Typography>
        </Sample>
        {showCssButton && <Button variant="primary">Finalizar pedido</Button>}
      </Samples>
    </Row>
  );
};

const BrandPanel: React.FC = () => {
  const restaurant = useRestaurant();
  const app = useApp();
  const resolvedBranding = useBranding();
  const { palette, paletteSource, title, description, logoThumbUrl, coverDesktopUrl, coverMobileUrl } =
    resolvedBranding ?? defaultBranding;
  const appBranding = createBranding(app.data ?? null, null);
  const restaurantBranding = createBranding(null, restaurant.data ?? null);

  return (
    <Container>
      <Sources>
        <Typography variant="body2" color="text.secondary">
          status das queries: restaurante {restaurant.status}, app {app.status}; marca{' '}
          {resolvedBranding === null ? 'pendente' : 'resolvida'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          app:{' '}
          {app.data
            ? `${app.data.kind} ${app.data.id}`
            : 'nulo (sem a variável do app, ou a leitura falhou; ver o console)'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          1. app — {formatSourcePair(appBranding, 'app')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          2. restaurante — {formatSourcePair(restaurantBranding, 'restaurant')}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          3. default do design — {formatPair(DEFAULT_PRIMARY_COLOR, DEFAULT_SECONDARY_COLOR)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          título: {title ?? 'ausente'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          logo: {logoThumbUrl ?? 'ausente'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          descrição: {description ?? 'ausente'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          capa desktop: {coverDesktopUrl ?? 'ausente'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          capa celular: {coverMobileUrl ?? 'ausente'}
        </Typography>
        <Typography variant="body2">
          Cada cor resolve independente: primary vem de {sourceLabels[paletteSource.primary]} e secondary de{' '}
          {sourceLabels[paletteSource.secondary]}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Na primary, a amostra à esquerda é o hex calculado em JS e o botão à direita lê a variável CSS. Os dois têm de
          bater.
        </Typography>
      </Sources>
      <BrandColorRow name="primary" color={palette.primary} source={paletteSource.primary} showCssButton />
      <BrandColorRow name="secondary" color={palette.secondary} source={paletteSource.secondary} />
    </Container>
  );
};

export default BrandPanel;

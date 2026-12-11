import { BrandPalette, createBrandPalette, isHexColor } from 'src/theme/palette';
import { App, AppBrandBackground, appBrandBackgrounds } from 'src/types/app';
import { Restaurant } from 'src/types/restaurant';

export type BrandingSource = 'app' | 'restaurant' | 'default';

export interface BrandingPaletteSource {
  primary: BrandingSource;
  secondary: BrandingSource;
}

export interface Branding {
  palette: BrandPalette;
  paletteSource: BrandingPaletteSource;
  title: string | null;
  description: string | null;
  logoThumbUrl: string | null;
  /** O logo cheio: o do app, senão a imagem do restaurante. É o favicon e o logo do ícone composto (#146). */
  logoUrl: string | null;
  coverDesktopUrl: string | null;
  coverMobileUrl: string | null;
  iconBackground: AppBrandBackground;
  splashBackground: AppBrandBackground;
  /** `false` só quando o app diz `online: false`; sem app (sem variável, 404, timeout) é `true`. */
  online: boolean;
  /** `true` só com `environment === 'test'`; ausente ou outro valor é produção. */
  testing: boolean;
}

function resolveBrandBackground(value: string | null | undefined): AppBrandBackground {
  return appBrandBackgrounds.find(background => background === value) ?? 'auto';
}

function firstColor(...candidates: (string | null | undefined)[]): string | null {
  return candidates.find(isHexColor) ?? null;
}

function firstText(...candidates: (string | null | undefined)[]): string | null {
  const found = candidates.find(candidate => typeof candidate === 'string' && candidate.trim().length > 0);

  return found ? found.trim() : null;
}

function resolveColorSource(appColor?: string | null, restaurantColor?: string | null): BrandingSource {
  if (isHexColor(appColor)) {
    return 'app';
  }

  if (isHexColor(restaurantColor)) {
    return 'restaurant';
  }

  return 'default';
}

export function createBranding(app: App | null, restaurant: Restaurant | null): Branding {
  return {
    palette: createBrandPalette(
      firstColor(app?.primary_color, restaurant?.primary_color),
      firstColor(app?.secondary_color, restaurant?.secondary_color)
    ),
    paletteSource: {
      primary: resolveColorSource(app?.primary_color, restaurant?.primary_color),
      secondary: resolveColorSource(app?.secondary_color, restaurant?.secondary_color),
    },
    title: firstText(app?.title, restaurant?.name),
    description: firstText(app?.description, restaurant?.description),
    // o slot da barra tem 36px: a miniatura da loja vem antes da imagem cheia, mas depois do logo do app
    logoThumbUrl: firstText(app?.logo_url, restaurant?.image?.imageThumbUrl, restaurant?.image?.imageUrl),
    logoUrl: firstText(app?.logo_url, restaurant?.image?.imageUrl),
    coverDesktopUrl: firstText(app?.cover_desktop_url, restaurant?.cover?.imageUrl),
    coverMobileUrl: firstText(app?.cover_mobile_url, restaurant?.mobile_cover?.imageUrl),
    iconBackground: resolveBrandBackground(app?.icon_background),
    splashBackground: resolveBrandBackground(app?.splash_background),
    online: app?.online !== false,
    testing: app?.environment === 'test',
  };
}

export function resolveTenantPrimaryColor(branding: Branding): string | null {
  if (branding.paletteSource.primary === 'default') {
    return null;
  }

  return branding.palette.primary.main;
}

export const defaultBranding: Branding = createBranding(null, null);

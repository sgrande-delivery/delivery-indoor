import type { App } from 'src/types/app';
import type { Restaurant } from 'src/types/restaurant';

export const DEFAULT_PRIMARY_COLOR = '#f0592a';
export const DEFAULT_SECONDARY_COLOR = '#4b4b4d';

export interface BrandingPalette {
  primary: string;
  secondary: string;
}

export interface Branding {
  palette: BrandingPalette;
  title: string | null;
  description: string | null;
  logoUrl: string | null;
  logoThumbUrl: string | null;
  coverDesktopUrl: string | null;
  coverMobileUrl: string | null;
  siteUrl: string | null;
  /** `false` só quando o app diz `online: false`; sem app (sem variável, 404, timeout) é `true` (RN-01, RN-02). */
  online: boolean;
  /** `true` só com `environment === 'test'`; ausente ou outro valor é produção (RN-02). */
  testing: boolean;
}

export type BrandingRestaurant = Pick<Restaurant, 'name' | 'description'> &
  Partial<Pick<Restaurant, 'primary_color' | 'secondary_color' | 'image' | 'cover' | 'mobile_cover'>>;

const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function isHexColor(value: string | null | undefined): value is string {
  return typeof value === 'string' && HEX_COLOR.test(value.trim());
}

export function firstColor(...candidates: (string | null | undefined)[]): string | null {
  for (const candidate of candidates) {
    if (isHexColor(candidate)) {
      return candidate.trim();
    }
  }

  return null;
}

export function firstText(...candidates: (string | null | undefined)[]): string | null {
  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim() !== '') {
      return candidate.trim();
    }
  }

  return null;
}

function resolveSiteUrl(fullSubdomain: string | null | undefined): string | null {
  const host = firstText(fullSubdomain);

  if (!host) {
    return null;
  }

  const url = `https://${host}`;

  try {
    return new URL(url).protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function createBranding(app: App | null, restaurant: BrandingRestaurant | null): Branding {
  return {
    palette: {
      primary: firstColor(app?.primary_color, restaurant?.primary_color) ?? DEFAULT_PRIMARY_COLOR,
      secondary: firstColor(app?.secondary_color, restaurant?.secondary_color) ?? DEFAULT_SECONDARY_COLOR,
    },
    title: firstText(app?.title, restaurant?.name),
    description: firstText(app?.description, restaurant?.description),
    logoUrl: firstText(app?.logo_url, restaurant?.image?.imageUrl),
    logoThumbUrl: firstText(app?.logo_url, restaurant?.image?.imageThumbUrl, restaurant?.image?.imageUrl),
    coverDesktopUrl: firstText(app?.cover_desktop_url, restaurant?.cover?.imageUrl),
    coverMobileUrl: firstText(app?.cover_mobile_url, restaurant?.mobile_cover?.imageUrl),
    siteUrl: resolveSiteUrl(app?.full_subdomain),
    online: app?.online !== false,
    testing: app?.environment === 'test',
  };
}

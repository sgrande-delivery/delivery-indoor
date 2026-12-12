import { Branding, resolveTenantPrimaryColor } from 'src/branding/branding';
import { resolveScaleBrandTones, resolveScaleSurfaces } from 'src/theme/brand-scale';
import { AppBrandBackground } from 'src/types/app';

const WHITE_BACKGROUND = '#FFFFFF';

export function resolveFixedBackground(branding: Branding, background: AppBrandBackground): string | null {
  if (background === 'white') {
    return WHITE_BACKGROUND;
  }

  const tones = resolveScaleBrandTones(resolveTenantPrimaryColor(branding), 'light');

  if (background === 'light') {
    return tones.soft;
  }

  if (background === 'dark') {
    return tones.strong;
  }

  return null;
}

export function resolveSplashBackground(branding: Branding): string {
  const fixed = resolveFixedBackground(branding, branding.splashBackground);

  if (fixed) {
    return fixed;
  }

  return resolveScaleSurfaces(resolveTenantPrimaryColor(branding), 'light').page;
}

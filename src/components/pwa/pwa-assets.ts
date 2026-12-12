import { BrandFieldCandidates } from '@/components/pwa/brand-field';
import { Branding, resolveTenantPrimaryColor } from 'src/branding/branding';
import { fnv1a } from 'src/helpers/fnv1a';
import { resolveScaleBrandTones, resolveScaleChrome, resolveScaleSurfaces } from 'src/theme/brand-scale';
import { pwaIconMetrics, pwaIconPurposes, pwaIconSizes } from 'src/theme/component-tokens';

export const PWA_ICON_PATH = '/pwa-icon';

export const PWA_ICON_CONTENT_TYPE = 'image/png';

export type PwaIconSize = (typeof pwaIconSizes)[number];

export type PwaIconPurpose = (typeof pwaIconPurposes)[number];

function createBrandVersion(parts: readonly (string | null)[]): string {
  return fnv1a(parts.map(part => part ?? '').join('|'));
}

export function isPwaIconSize(value: number): value is PwaIconSize {
  return (pwaIconSizes as readonly number[]).includes(value);
}

export function isPwaIconPurpose(value: string): value is PwaIconPurpose {
  return (pwaIconPurposes as readonly string[]).includes(value);
}

export function createPwaIconPath(branding: Branding, size: PwaIconSize, purpose: PwaIconPurpose = 'any'): string {
  const version = createBrandVersion([branding.palette.primary.main, branding.logoUrl, branding.iconBackground]);

  return `${PWA_ICON_PATH}?size=${size}&purpose=${purpose}&v=${version}`;
}

export function resolvePwaIconLogoFraction(purpose: PwaIconPurpose): number {
  return pwaIconMetrics.logoFraction[purpose];
}

export function resolveBrandFieldCandidates(branding: Branding): BrandFieldCandidates {
  const primary = resolveTenantPrimaryColor(branding);
  const surface = resolveScaleSurfaces(primary, 'light');
  const chrome = resolveScaleChrome(primary, 'light');

  return [
    surface.card,
    branding.palette.primary.main,
    resolveScaleBrandTones(primary, 'light').strong,
    chrome.raised,
    chrome.base,
    surface.ink,
  ];
}

export function resolveBrandFallbackField(branding: Branding): string {
  return branding.palette.primary.main;
}

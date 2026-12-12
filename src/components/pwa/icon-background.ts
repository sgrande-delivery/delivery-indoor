import { resolveBrandField } from '@/components/pwa/brand-field';
import { resolveBrandFallbackField, resolveBrandFieldCandidates } from '@/components/pwa/pwa-assets';
import { resolveFixedBackground } from '@/components/pwa/brand-background';
import { Branding } from 'src/branding/branding';

export async function resolveIconBackground(branding: Branding, logoSrc: string | null): Promise<string> {
  if (!logoSrc) {
    return resolveBrandFallbackField(branding);
  }

  const fixed = resolveFixedBackground(branding, branding.iconBackground);

  if (fixed) {
    return fixed;
  }

  return resolveBrandField(logoSrc, resolveBrandFieldCandidates(branding), resolveBrandFallbackField(branding));
}

import BrandIcon from '@/components/pwa/BrandIcon';
import { resolveIconBackground } from '@/components/pwa/icon-background';
import { LOGO_MAX_BYTES, loadBrandImage } from '@/components/pwa/load-brand-image';
import {
  isPwaIconPurpose,
  isPwaIconSize,
  resolveBrandFallbackField,
  resolvePwaIconLogoFraction,
} from '@/components/pwa/pwa-assets';
import { renderPng } from '@/components/pwa/render-png';
import { loadBoot } from 'src/services/server/boot';

export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

export async function GET(request: Request): Promise<Response> {
  const { searchParams } = new URL(request.url);
  const size = Number(searchParams.get('size'));
  const purpose = searchParams.get('purpose') ?? 'any';

  if (!isPwaIconSize(size) || !isPwaIconPurpose(purpose)) {
    return new Response('invalid size or purpose', { status: 400 });
  }

  const { branding } = await loadBoot();
  const logoSrc = await loadBrandImage(branding.logoUrl, LOGO_MAX_BYTES);

  const field = await resolveIconBackground(branding, logoSrc);
  const fallback = resolveBrandFallbackField(branding);

  return renderPng(
    withImages => (
      <BrandIcon
        size={size}
        background={withImages ? field : fallback}
        logoSrc={withImages ? logoSrc : null}
        logoFraction={resolvePwaIconLogoFraction(purpose)}
      />
    ),
    { width: size, height: size }
  );
}

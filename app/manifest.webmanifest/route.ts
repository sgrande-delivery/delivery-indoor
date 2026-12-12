import { resolveSplashBackground } from '@/components/pwa/brand-background';
import { PWA_ICON_CONTENT_TYPE, PwaIconPurpose, PwaIconSize, createPwaIconPath } from '@/components/pwa/pwa-assets';
import { Branding } from 'src/branding/branding';
import { loadBoot } from 'src/services/server/boot';

export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

const CACHE_CONTROL = 'public, max-age=0, s-maxage=60';

interface ManifestIcon {
  src: string;
  sizes: string;
  type: string;
  purpose: PwaIconPurpose;
}

function buildIcon(branding: Branding, size: PwaIconSize, purpose: PwaIconPurpose): ManifestIcon {
  return {
    src: createPwaIconPath(branding, size, purpose),
    sizes: `${size}x${size}`,
    type: PWA_ICON_CONTENT_TYPE,
    purpose,
  };
}

export async function GET(): Promise<Response> {
  const { branding } = await loadBoot();

  // Sem orientation: o tablet da mesa roda nas duas orientações (RN-09). Sem ?rid=: a loja é a do projeto.
  const manifest = {
    short_name: branding.title ?? undefined,
    name: branding.title ?? undefined,
    description: branding.description ?? undefined,
    lang: 'pt-BR',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    theme_color: branding.palette.primary.main,
    background_color: resolveSplashBackground(branding),
    icons: [buildIcon(branding, 192, 'any'), buildIcon(branding, 512, 'any'), buildIcon(branding, 512, 'maskable')],
  };

  return new Response(JSON.stringify(manifest), {
    headers: { 'content-type': 'application/manifest+json; charset=utf-8', 'cache-control': CACHE_CONTROL },
  });
}

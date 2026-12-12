import { PLATFORM_FAVICON_SRC } from 'src/branding/platform';
import { LOGO_MAX_BYTES, loadBrandImage } from 'src/components/pwa/load-brand-image';
import { loadBoot } from 'src/services/server/boot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CACHE_CONTROL = 'public, max-age=0, s-maxage=60';

// O logo pode ser um SVG enviado pelo gestor, e esta rota o serve pela origem do app: aberto direto na
// URL, ele vira documento, e um <script> dele rodaria com o localStorage da mesa. Como favicon nada muda.
const LOGO_SECURITY_HEADERS = {
  'content-security-policy': "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",
  'x-content-type-options': 'nosniff',
};

const DATA_URL = /^data:([^;]+);base64,(.*)$/s;

function redirectToPlatform(): Response {
  // public/ é servido pela CDN e não entra no bundle da função: redirect relativo, não leitura de disco
  return new Response(null, {
    status: 307,
    headers: { location: PLATFORM_FAVICON_SRC, 'cache-control': CACHE_CONTROL },
  });
}

export async function GET(): Promise<Response> {
  try {
    const { branding } = await loadBoot();
    const logo = await loadBrandImage(branding.logoUrl, LOGO_MAX_BYTES);
    const match = logo ? DATA_URL.exec(logo) : null;

    if (!match) {
      return redirectToPlatform();
    }

    return new Response(new Uint8Array(Buffer.from(match[2], 'base64')), {
      status: 200,
      headers: { 'content-type': match[1], 'cache-control': CACHE_CONTROL, ...LOGO_SECURITY_HEADERS },
    });
  } catch (error) {
    console.error(`branding: falha ao montar o favicon (${error instanceof Error ? error.message : 'erro'})`);

    return redirectToPlatform();
  }
}

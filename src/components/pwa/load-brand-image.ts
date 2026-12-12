const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/svg+xml'];

const FETCH_TIMEOUT_MS = 4000;

export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

export const SPLASH_MAX_BYTES = 4 * 1024 * 1024;

function reject(url: string, reason: string): null {
  console.error(`pwa: imagem da marca descartada (${reason}), o ícone sai sem ela: ${url}`);

  return null;
}

export async function loadBrandImage(url: string | null, maxBytes: number): Promise<string | null> {
  if (!url) {
    return null;
  }

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    const contentType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';

    if (!response.ok) {
      return reject(url, `status ${response.status}`);
    }

    if (!ACCEPTED_TYPES.includes(contentType)) {
      return reject(url, `content-type "${contentType}" não suportado`);
    }

    const declaredLength = Number(response.headers.get('content-length'));

    if (declaredLength > maxBytes) {
      return reject(url, `${declaredLength} bytes acima do teto de ${maxBytes}`);
    }

    const bytes = await response.arrayBuffer();

    if (bytes.byteLength === 0 || bytes.byteLength > maxBytes) {
      return reject(url, `${bytes.byteLength} bytes fora de 1..${maxBytes}`);
    }

    return `data:${contentType};base64,${Buffer.from(bytes).toString('base64')}`;
  } catch (error) {
    return reject(url, error instanceof Error ? error.message : 'falha ao baixar');
  }
}

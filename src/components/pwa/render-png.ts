import { ImageResponse } from 'next/og';
import type { ImageResponseOptions } from 'next/server';
import { ReactElement } from 'react';

const CACHE_CONTROL = 'public, max-age=0, s-maxage=60';

export async function renderPng(
  render: (withImages: boolean) => ReactElement,
  size: { width: number; height: number },
  fonts?: ImageResponseOptions['fonts']
): Promise<Response> {
  for (const withImages of [true, false]) {
    try {
      const rendered = new ImageResponse(render(withImages), { ...size, fonts });
      const body = await rendered.arrayBuffer();

      return new Response(body, { headers: { 'content-type': 'image/png', 'cache-control': CACHE_CONTROL } });
    } catch (error) {
      console.error(`pwa: falha ao renderizar ${size.width}x${size.height} (com imagens: ${withImages})`, error);
    }
  }

  console.error(`pwa: nenhuma renderização de ${size.width}x${size.height} funcionou, respondendo 500`);

  return new Response('could not render image', { status: 500 });
}

import { ImageResponse } from 'next/og';
import { createElement } from 'react';
import { inflateSync } from 'node:zlib';
import { rgbToOklch } from 'src/theme/oklch';
import { toRgb } from 'src/theme/palette';
import { pwaIconMetrics } from 'src/theme/component-tokens';

interface InkPixel {
  alpha: number;
  red: number;
  green: number;
  blue: number;
}

interface DecodedPng {
  width: number;
  height: number;
  data: Uint8Array;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const BYTES_PER_PIXEL = 4;
const MINIMUM_ALPHA = 0.02;
const CHANNEL_MAX = 255;

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft;
  const distanceLeft = Math.abs(estimate - left);
  const distanceUp = Math.abs(estimate - up);
  const distanceUpLeft = Math.abs(estimate - upLeft);

  if (distanceLeft <= distanceUp && distanceLeft <= distanceUpLeft) {
    return left;
  }

  return distanceUp <= distanceUpLeft ? up : upLeft;
}

function decodePng(bytes: Uint8Array): DecodedPng | null {
  const buffer = Buffer.from(bytes);

  if (buffer.length < 33 || PNG_SIGNATURE.some((value, index) => buffer[index] !== value)) {
    console.error('pwa: sondagem do campo recebeu um arquivo que não é PNG');

    return null;
  }

  let offset = 8;
  let header: { width: number; height: number } | null = null;
  const chunks: Uint8Array[] = [];

  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    const body = buffer.subarray(offset + 8, offset + 8 + length);

    if (type === 'IHDR') {
      const depth = body[8];
      const colorType = body[9];
      const interlace = body[12];

      if (depth !== 8 || colorType !== 6 || interlace !== 0) {
        console.error(
          `pwa: sondagem do campo esperava PNG 8-bit RGBA sem entrelaçamento, veio depth=${depth} colorType=${colorType} interlace=${interlace}`
        );

        return null;
      }

      header = { width: body.readUInt32BE(0), height: body.readUInt32BE(4) };
    }

    if (type === 'IDAT') {
      chunks.push(new Uint8Array(body));
    }

    if (type === 'IEND') {
      break;
    }

    offset += 12 + length;
  }

  if (!header) {
    console.error('pwa: sondagem do campo recebeu PNG sem IHDR');

    return null;
  }

  const raw = inflateSync(new Uint8Array(Buffer.concat(chunks)));
  const stride = header.width * BYTES_PER_PIXEL;
  const data = new Uint8Array(stride * header.height);

  if (raw.length < (stride + 1) * header.height) {
    console.error('pwa: sondagem do campo recebeu PNG truncado');

    return null;
  }

  for (let row = 0; row < header.height; row += 1) {
    const filter = raw[row * (stride + 1)];
    const source = row * (stride + 1) + 1;
    const target = row * stride;

    for (let column = 0; column < stride; column += 1) {
      const left = column >= BYTES_PER_PIXEL ? data[target + column - BYTES_PER_PIXEL] : 0;
      const up = row > 0 ? data[target - stride + column] : 0;
      const upLeft = row > 0 && column >= BYTES_PER_PIXEL ? data[target - stride + column - BYTES_PER_PIXEL] : 0;
      const value = raw[source + column];
      let predictor = 0;

      if (filter === 1) {
        predictor = left;
      } else if (filter === 2) {
        predictor = up;
      } else if (filter === 3) {
        predictor = Math.floor((left + up) / 2);
      } else if (filter === 4) {
        predictor = paeth(left, up, upLeft);
      }

      data[target + column] = (value + predictor) & 0xff;
    }
  }

  return { width: header.width, height: header.height, data };
}

async function renderProbe(logoSrc: string, background: string): Promise<DecodedPng | null> {
  const side = pwaIconMetrics.fieldProbe.sampleSize;
  const element = createElement(
    'div',
    { style: { display: 'flex', width: side, height: side, backgroundColor: background } },
    createElement('img', { src: logoSrc, alt: '', width: side, height: side, style: { objectFit: 'contain' } })
  );
  const response = new ImageResponse(element, { width: side, height: side });

  return decodePng(new Uint8Array(await response.arrayBuffer()));
}

async function probeLogoInk(logoSrc: string): Promise<InkPixel[] | null> {
  const [onWhite, onBlack] = await Promise.all([renderProbe(logoSrc, '#FFFFFF'), renderProbe(logoSrc, '#000000')]);

  if (!onWhite || !onBlack) {
    return null;
  }

  if (onWhite.data.length !== onBlack.data.length) {
    console.error('pwa: as duas sondagens do logo saíram com tamanhos diferentes');

    return null;
  }

  const ink: InkPixel[] = [];

  for (let index = 0; index < onWhite.data.length; index += BYTES_PER_PIXEL) {
    const passed =
      (onWhite.data[index] -
        onBlack.data[index] +
        onWhite.data[index + 1] -
        onBlack.data[index + 1] +
        onWhite.data[index + 2] -
        onBlack.data[index + 2]) /
      (3 * CHANNEL_MAX);
    const alpha = Math.min(1, Math.max(0, 1 - passed));

    if (alpha >= MINIMUM_ALPHA) {
      ink.push({
        alpha,
        red: Math.min(CHANNEL_MAX, onBlack.data[index] / alpha),
        green: Math.min(CHANNEL_MAX, onBlack.data[index + 1] / alpha),
        blue: Math.min(CHANNEL_MAX, onBlack.data[index + 2] / alpha),
      });
    }
  }

  return ink;
}

function toOklab(red: number, green: number, blue: number): [number, number, number] {
  const { l, c, h } = rgbToOklch([red, green, blue]);

  return [l, c * Math.cos(h), c * Math.sin(h)];
}

function measureLostInk(ink: InkPixel[], field: string): number {
  const fieldRgb = toRgb(field);
  const fieldLab = toOklab(fieldRgb[0], fieldRgb[1], fieldRgb[2]);
  let total = 0;
  let lost = 0;

  for (const pixel of ink) {
    const red = pixel.alpha * pixel.red + (1 - pixel.alpha) * fieldRgb[0];
    const green = pixel.alpha * pixel.green + (1 - pixel.alpha) * fieldRgb[1];
    const blue = pixel.alpha * pixel.blue + (1 - pixel.alpha) * fieldRgb[2];
    const [l, a, b] = toOklab(red, green, blue);
    const distance = Math.hypot(l - fieldLab[0], a - fieldLab[1], b - fieldLab[2]);

    total += pixel.alpha;

    if (distance < pwaIconMetrics.fieldProbe.mergeDeltaE) {
      lost += pixel.alpha;
    }
  }

  return total === 0 ? 0 : lost / total;
}

export type BrandFieldCandidates = readonly [string, ...string[]];

function resolveCeiling(index: number): number {
  const { preferredMaxLostInk, maxLostInk } = pwaIconMetrics.fieldProbe;

  return index === 0 ? preferredMaxLostInk : maxLostInk;
}

/**
 * O campo do ícone, escolhido medindo o logo contra os candidatos — o primeiro que o preserve ganha.
 *
 * **O candidato de índice 0 é julgado por outro teto** (`preferredMaxLostInk`, ~7x o dos demais), e a razão é a
 * RN-371.1: a sondagem mede fusão de cor pixel a pixel e não distingue "esta tinta sumiu" de "esta tinta é o
 * vazado". Num logo vazado a tinta clara que se funde com o campo claro é como o símbolo funciona — o logo do
 * tenant de dev funde 50,7% da tinta no branco e lê inteiro —, então o preferido só é reprovado quando o logo
 * desaparece nele, que é o caso de um wordmark claro inteiro.
 *
 * O `fallback` não é o primeiro candidato: é o que a rota pinta quando não há logo para medir (RN-371.2). Sem
 * logo o ícone é a primária da marca; o preferido claro, sozinho, seria um quadrado branco vazio — marca
 * ausente, não marca em claro.
 */
export async function resolveBrandField(
  logoSrc: string | null,
  candidates: BrandFieldCandidates,
  fallback: string
): Promise<string> {
  if (!logoSrc) {
    return fallback;
  }

  try {
    const ink = await probeLogoInk(logoSrc);

    if (!ink) {
      return fallback;
    }

    if (ink.length === 0) {
      console.error(`pwa: a sondagem não encontrou tinta no logo, usando ${fallback}`);

      return fallback;
    }

    let best = fallback;
    let bestLost = Infinity;

    for (const [index, candidate] of candidates.entries()) {
      const lost = measureLostInk(ink, candidate);

      if (lost <= resolveCeiling(index)) {
        return candidate;
      }

      if (lost < bestLost) {
        best = candidate;
        bestLost = lost;
      }
    }

    console.error(`pwa: nenhum campo passa na sondagem do logo, usando ${best} (tinta perdida ${bestLost.toFixed(3)})`);

    return best;
  } catch (error) {
    console.error('pwa: sondagem do campo falhou, usando a primária da marca', error);

    return fallback;
  }
}

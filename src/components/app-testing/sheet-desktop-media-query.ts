import { overlayMediaQuery } from '@/theme';

// O degrau é o do `Overlay`: quando ele vira diálogo, o conteúdo do aviso veste as medidas desktop.
// `overlayMediaQuery` não traz o prefixo `@media`, que o Emotion exige na chave.
export const SHEET_DESKTOP_MEDIA_QUERY = `@media ${overlayMediaQuery}`;

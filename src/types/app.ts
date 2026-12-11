export type AppKind = 'delivery' | 'mesa';

export type AppEnvironment = 'test' | 'production';

export const appBrandBackgrounds = ['auto', 'white', 'light', 'dark'] as const;

export type AppBrandBackground = (typeof appBrandBackgrounds)[number];

export interface App {
  id: string;
  kind: AppKind;
  online: boolean;
  environment: AppEnvironment;
  version: number;
  title: string | null;
  description: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  logo_url: string | null;
  cover_desktop_url: string | null;
  cover_mobile_url: string | null;
  splash_url: string | null;
  icon_background: AppBrandBackground;
  splash_background: AppBrandBackground;
  path: string | null;
  full_subdomain: string | null;
}

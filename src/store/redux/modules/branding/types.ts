import type { Branding } from 'src/branding/branding';

export const SET_BRANDING = '@branding/SET_BRANDING';

interface SetBranding {
  type: typeof SET_BRANDING;
  branding: Branding;
}

export type BrandingActionTypes = SetBranding;

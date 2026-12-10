import type { Branding } from 'src/branding/branding';
import { BrandingActionTypes, SET_BRANDING } from './types';

export function setBranding(branding: Branding): BrandingActionTypes {
  return {
    type: SET_BRANDING,
    branding,
  };
}

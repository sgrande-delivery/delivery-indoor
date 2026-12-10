import type { Branding } from 'src/branding/branding';
import { BrandingActionTypes, SET_BRANDING } from './types';

export const INITIAL_STATE: Branding | null = null;

export default function branding(state = INITIAL_STATE, action: BrandingActionTypes): Branding | null {
  switch (action.type) {
    case SET_BRANDING: {
      return action.branding;
    }

    default: {
      return state;
    }
  }
}

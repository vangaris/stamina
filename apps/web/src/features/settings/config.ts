import { EMERGENCY_NUMBER } from '@stamina/domain';

/** The numbers Settings → Safety shows: the EU-wide emergency number and, for Greece, the ambulance (EKAB). */
export const EMERGENCY_NUMBERS = {
  eu: EMERGENCY_NUMBER,
  greeceAmbulance: '166',
} as const;

import type { KeySpecItem } from '@/lib/data/product-detail';

/**
 * A headline figure as the admin typed it, split for display: "95" + "KM/H", but also "≥85", "4.5L" or
 * "Electric". Text without a number is shown as it is, never as 0.
 */
export function toKeySpec(label: string, rawValue: string | undefined, unit?: string): KeySpecItem | null {
  const text = (rawValue ?? '').trim();
  if (!text) return null;
  const match = /^([^\d]*)(\d+(?:\.\d+)?)(.*)$/.exec(text);
  if (!match) return { label, text, unit };
  const [, prefix, number, rest] = match;
  // A second number ("150/160", "3.00-17") is not one figure that can be counted up to.
  if (/\d/.test(rest)) return { label, text, unit };
  return { label, value: Number(number), prefix: prefix.trim() || undefined, unit: [rest.trim(), unit?.trim()].filter(Boolean).join(' ') || undefined };
}

/** Standard spec names (as stored, without the unit in brackets) and their key under productDetail.specs. */
const SPEC_KEYS: Record<string, string> = {
  DISPLACEMENT: 'displacement',
  WHEELBASE: 'wheelbase',
  BOREXSTROKE: 'boreStroke',
  LXWXH: 'dimensions',
  COMPRESSIONRATIO: 'compressionRatio',
  MINGROUNDCLEARANCE: 'minGroundClearance',
  GROUNDCLEARANCE: 'groundClearance',
  MAXPOWER: 'maxPower',
  MAXTORQUE: 'maxTorque',
  NW: 'weight',
  LADENWEIGHT: 'ladenWeight',
  SEATHEIGHT: 'seatHeight',
  BRAKE: 'brake',
  MAXSPEED: 'maxSpeed',
  TYRESIZE: 'tyreSize',
  WHEELRIM: 'wheelRim',
  IGNITION: 'ignition',
  FUELTANKCAPACITY: 'fuelTankCapacity',
  STARTER: 'starter',
  CLUTCHTYPE: 'clutchType',
  ENGINETYPE: 'engineType',
};

/** Translation key for a standard spec name, or undefined for one the admin made up (shown as typed). */
export function specLabelKey(label: string): string | undefined {
  return SPEC_KEYS[label.replace(/\([^)]*\)/g, '').toUpperCase().replace(/[^A-Z]/g, '')];
}

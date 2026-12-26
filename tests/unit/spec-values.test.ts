import { describe, expect, it } from 'vitest';
import { specLabelKey, toKeySpec } from '@/lib/products/spec-values';
import en from '@/messages/en.json';
import fr from '@/messages/fr.json';
import zh from '@/messages/zh.json';

describe('toKeySpec', () => {
  it('reads plain and decimal figures', () => {
    expect(toKeySpec('MAX SPEED', '95', 'KM/H')).toMatchObject({ value: 95, unit: 'KM/H' });
    expect(toKeySpec('TANK', '4.5', 'L')).toMatchObject({ value: 4.5 });
  });
  it('keeps a sign and a unit typed into the value', () =>
    expect(toKeySpec('MAX SPEED', '≥85km/h', '')).toMatchObject({ prefix: '≥', value: 85, unit: 'km/h' }));
  it('shows words as words, never as 0', () => {
    const spec = toKeySpec('MAX SPEED', 'TBC', '');
    expect(spec).toMatchObject({ text: 'TBC' });
    expect(spec?.value).toBeUndefined();
  });
  it('does not turn a range into one number', () => expect(toKeySpec('CLEARANCE', '150/160', 'MM')).toMatchObject({ text: '150/160' }));
  it('leaves out an empty value', () => expect(toKeySpec('N.W', ' ')).toBeNull());
});

describe('specLabelKey', () => {
  const labels = ['MAX SPEED', 'N.W', 'GROUND CLEARANCE', 'LADEN WEIGHT', 'FUEL TANK CAPACITY', 'DISPLACEMENT(ML)', 'WHEELBASE(MM)',
    'SEAT HEIGHT(MM)', 'TYRE SIZE', 'MAX POWER(KW/RPM)', 'MAX TORQUE(N.m/RPM)', 'L(MM)XW(MM)XH(MM)', 'BORE(MM)XSTROKE(MM)',
    'IGNITION', 'STARTER', 'BRAKE', 'WHEEL / RIM', 'ENGINE TYPE'];
  it.each(labels)('has a translation of "%s" in every language', (label) => {
    const key = specLabelKey(label);
    expect(key).toBeDefined();
    for (const messages of [en, fr, zh]) expect((messages.productDetail.specs as Record<string, string>)[key!]).toBeTruthy();
  });
  it('leaves other labels as typed', () => expect(specLabelKey('Cargo box')).toBeUndefined());
});

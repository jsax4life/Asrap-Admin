import { describe, expect, it } from 'vitest';
import { placeOf } from './place';

describe('placeOf', () => {
  it('affiche la ville et le pays choisis à l’inscription', () => {
    expect(placeOf({ city: "N'Djamena", country: 'Tchad' })).toEqual({ city: "N'Djamena", country: 'Tchad' });
    expect(placeOf({ city: 'Paris', country: 'France' }, 'en')).toEqual({ city: 'Paris', country: 'France' });
  });
  it('un seul nom pour le Tchad, selon la langue', () => {
    expect(placeOf({ city: 'Sarh', country: 'Chad' }, 'fr').country).toBe('Tchad');
    expect(placeOf({ city: 'Sarh', country: 'Tchad' }, 'en').country).toBe('Chad');
  });
  it('ne devine rien quand la ville manque', () => {
    for (const city of [null, undefined, '', ' ', 'Unknown']) expect(placeOf({ city, country: 'Chad' })).toEqual({ city: null, country: null });
  });
});

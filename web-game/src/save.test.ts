import { describe, expect, it } from 'vitest';
import { createDefaultSave, normalizeSave } from './save';

describe('normalizeSave', () => {
  it('returns defaults when no saved data exists', () => {
    expect(normalizeSave(null)).toEqual(createDefaultSave());
  });

  it('recovers from malformed JSON and non-object JSON', () => {
    expect(normalizeSave('{broken')).toEqual(createDefaultSave());
    expect(normalizeSave('null')).toEqual(createDefaultSave());
    expect(normalizeSave('[]')).toEqual(createDefaultSave());
  });

  it('clamps chapter progress to the campaign range', () => {
    expect(normalizeSave(JSON.stringify({ unlockedChapterIndex: 99 })).unlockedChapterIndex).toBe(5);
    expect(normalizeSave(JSON.stringify({ unlockedChapterIndex: -4 })).unlockedChapterIndex).toBe(1);
  });

  it('normalizes currencies and scores to non-negative integers', () => {
    const save = normalizeSave(JSON.stringify({ featherShards: -5, endlessBestScore: 12.9 }));
    expect(save.featherShards).toBe(0);
    expect(save.endlessBestScore).toBe(12);
  });

  it('filters invalid scroll IDs and removes duplicates', () => {
    const save = normalizeSave(JSON.stringify({ collectedScrollIds: ['one', 2, 'one', null, 'two'] }));
    expect(save.collectedScrollIds).toEqual(['one', 'two']);
  });

  it('accepts only supported language and boolean values', () => {
    const save = normalizeSave(JSON.stringify({
      language: 'fr',
      invertY: 'true',
      adFreeInterstitials: 1
    }));
    expect(save.language).toBe('en');
    expect(save.invertY).toBe(false);
    expect(save.adFreeInterstitials).toBe(false);
  });

  it('preserves valid settings and daily claim timestamp', () => {
    const save = normalizeSave(JSON.stringify({
      language: 'hi',
      selectedHeroId: 'jatayu_adult',
      invertY: true,
      lastDailyClaimIso: '2027-01-01T00:00:00.000Z',
      adFreeInterstitials: true
    }));
    expect(save.language).toBe('hi');
    expect(save.selectedHeroId).toBe('jatayu_adult');
    expect(save.invertY).toBe(true);
    expect(save.lastDailyClaimIso).toBe('2027-01-01T00:00:00.000Z');
    expect(save.adFreeInterstitials).toBe(true);
  });

  it('floors fractional chapter progress and score values', () => {
    const save = normalizeSave(JSON.stringify({ unlockedChapterIndex: 3.8, featherShards: 7.9 }));
    expect(save.unlockedChapterIndex).toBe(3);
    expect(save.featherShards).toBe(7);
  });

  it('falls back when hero ID is empty and drops non-string scroll entries', () => {
    const save = normalizeSave(JSON.stringify({
      selectedHeroId: '',
      collectedScrollIds: ['scroll-a', 42, null, 'scroll-b']
    }));
    expect(save.selectedHeroId).toBe('jatayu_elder');
    expect(save.collectedScrollIds).toEqual(['scroll-a', 'scroll-b']);
  });
});

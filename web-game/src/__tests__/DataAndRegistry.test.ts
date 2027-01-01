import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../data/chapters';
import { getCharacter, listAllCharacters, registerCharacter } from '../data/characters';

describe('Characters & Chapters Data Integrity', () => {
  it('defines valid flight tuning envelopes (vMin < vCruise < vMax) for all characters', () => {
    for (const char of listAllCharacters()) {
      expect(char.tuning.vMin).toBeLessThan(char.tuning.vCruise);
      expect(char.tuning.vCruise).toBeLessThan(char.tuning.vMax);
      expect(char.visuals.scale).toBeGreaterThan(0);
    }
  });

  it('supports dynamic plug-and-play character registration', () => {
    registerCharacter({
      id: 'abhimanyu_test',
      heroFamily: 'arjuna',
      displayName: { en: 'Abhimanyu', hi: 'अभिमन्यु' },
      title: { en: 'Chakravyuh Warrior', hi: 'चक्रव्यूह वीर' },
      ageStage: 'custom_hero',
      unlockedByDefault: true,
      meshBuilderId: 'upcoming_placeholder',
      abilities: ['sky_dash', 'talon_strike'],
      visuals: getCharacter('jatayu_adult').visuals,
      tuning: getCharacter('jatayu_adult').tuning
    });
    expect(getCharacter('abhimanyu_test').displayName.en).toBe('Abhimanyu');
  });

  it('contains 5 story chapters with 15 unique Katha Scrolls and protected Ch 5 Moksha', () => {
    const storyChapters = CHAPTERS.filter((c) => !c.isEndless);
    expect(storyChapters).toHaveLength(5);

    const scrollIds = new Set<string>();
    for (const ch of storyChapters) {
      expect(ch.scrolls).toHaveLength(3);
      for (const s of ch.scrolls) {
        expect(scrollIds.has(s.id)).toBe(false);
        scrollIds.add(s.id);
      }
      expect(getCharacter(ch.characterId).id).toBe(ch.characterId);
    }
    expect(scrollIds.size).toBe(15);

    const ch5 = storyChapters.find((c) => c.index === 5)!;
    expect(ch5.noFailState).toBe(true);
    expect(ch5.noInterstitialZone).toBe(true);

    // Chapters 1, 2, 3, 5 must have finishLine beacons; Ch 4 is boss-driven
    for (const ch of storyChapters) {
      if (ch.index === 4) {
        expect(ch.hasBoss).toBe(true);
      } else {
        expect(ch.finishLine).toBeDefined();
        expect(ch.finishLine!.minRingsRequired).toBeLessThanOrEqual(ch.ringCount);
      }
    }
  });
});

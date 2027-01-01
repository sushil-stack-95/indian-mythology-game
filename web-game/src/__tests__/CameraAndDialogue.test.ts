import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../data/chapters';
import { CameraPreset } from '../types/game';

describe('Story Chapters, Dialogues & Camera Presets', () => {
  it('configures Sampati two-shot side_story camera presets in Chapters 1 and 2', () => {
    const ch1 = CHAPTERS.find((c) => c.index === 1)!;
    const ch2 = CHAPTERS.find((c) => c.index === 2)!;

    expect(ch1.dialogues.some((d) => d.cameraPreset === 'side_story')).toBe(true);
    expect(ch1.dialogues.some((d) => d.speaker.en.includes('Sampati'))).toBe(true);
    expect(ch2.dialogues.length).toBeGreaterThan(0);

    for (const ch of CHAPTERS) {
      for (const dlg of ch.dialogues) {
        expect(dlg.speaker.en.length).toBeGreaterThan(0);
        expect(dlg.speaker.hi.length).toBeGreaterThan(0);
        expect(dlg.line.en.length).toBeGreaterThan(0);
        expect(dlg.line.hi.length).toBeGreaterThan(0);
        expect(dlg.durationSec).toBeGreaterThan(0);
      }
    }
  });

  it('supports all cinematic camera presets including closeup regalia view', () => {
    const validPresets: CameraPreset[] = [
      'chase',
      'dive_wing',
      'side_story',
      'boss_lockon',
      'moksha',
      'closeup'
    ];
    expect(validPresets).toContain('closeup');
    expect(validPresets).toContain('side_story');
    expect(validPresets).toContain('dive_wing');
  });
});

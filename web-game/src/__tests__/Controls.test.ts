// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { TwoInputControls } from '../engine/Controls';

describe('TwoInputControls', () => {
  it('handles keyboard steer, invertY, tap vs hold-release discrimination', () => {
    const canvas = document.createElement('canvas');
    const actionBtn = document.createElement('button');
    const controls = new TwoInputControls(canvas);
    controls.bindActionButton(actionBtn);

    // Press W (climb +1)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
    let input = controls.sampleFlightInput(1 / 60);
    expect(input.steerY).toBeGreaterThan(0.9);

    // Enable Invert Y -> W should push nose down (-1)
    controls.setInvertY(true);
    input = controls.sampleFlightInput(1 / 60);
    expect(input.steerY).toBeLessThan(-0.9);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }));

    // Quick Tap on Space (< 0.24s) triggers flap + tap event
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    controls.sampleFlightInput(0.05);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' }));

    const tapInput = controls.sampleFlightInput(0.016);
    expect(tapInput.flapTriggered).toBe(true);
    const tapEvents = controls.consumeActionEvents();
    expect(tapEvents).toHaveLength(1);
    expect(tapEvents[0].type).toBe('tap');

    // Long Hold on Action Button (>= 0.24s) activates Sun Dive then fires hold_release
    actionBtn.dispatchEvent(new Event('pointerdown'));
    const diveInput = controls.sampleFlightInput(0.3);
    expect(diveInput.isDiving).toBe(true);
    actionBtn.dispatchEvent(new Event('pointerup'));

    const holdEvents = controls.consumeActionEvents();
    expect(holdEvents).toHaveLength(1);
    expect(holdEvents[0].type).toBe('hold_release');
  });
});

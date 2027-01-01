import { describe, expect, it, vi } from 'vitest';
import { AdMobManager } from '../engine/AdMobManager';

describe('AdMobManager Policy & Cooldowns', () => {
  it('blocks R1 revive on no-fail chapters (Ch 1 & Ch 5) and limits to 1 per run', async () => {
    const modal = vi.fn(async () => true);
    const adMob = new AdMobManager(modal);

    expect(adMob.canOfferRevive(1)).toBe(false);
    expect(adMob.canOfferRevive(5)).toBe(false);
    expect(adMob.canOfferRevive(4)).toBe(true);

    const first = await adMob.showRewarded('R1_REVIVE', 'en');
    expect(first.rewarded).toBe(true);
    expect(adMob.canOfferRevive(4)).toBe(false);

    const second = await adMob.showRewarded('R1_REVIVE', 'en');
    expect(second.shown).toBe(false);

    adMob.resetAttemptState();
    expect(adMob.canOfferRevive(4)).toBe(true);
  });

  it('strictly blocks interstitials entering or exiting Chapter 5 (Moksha)', async () => {
    const modal = vi.fn(async () => true);
    const adMob = new AdMobManager(modal);

    const enterCh5 = await adMob.tryShowInterstitial('I1_CHAPTER_TRANSITION', 4, 5, 'en');
    expect(enterCh5.shown).toBe(false);
    expect(enterCh5.reason).toContain('Chapter 5');

    const exitCh5 = await adMob.tryShowInterstitial('I1_CHAPTER_TRANSITION', 5, 0, 'en');
    expect(exitCh5.shown).toBe(false);
    expect(modal).not.toHaveBeenCalled();
  });

  it('enforces 2+ fails on I2_RETRY_COOLDOWN and 150s shared cooldown after Rewarded ads', async () => {
    const modal = vi.fn(async () => true);
    const adMob = new AdMobManager(modal);

    adMob.registerFailure(); // 1 fail
    const fail1 = await adMob.tryShowInterstitial('I2_RETRY_COOLDOWN', 2, 2, 'en');
    expect(fail1.shown).toBe(false);

    adMob.registerFailure(); // 2 fails
    const fail2 = await adMob.tryShowInterstitial('I2_RETRY_COOLDOWN', 2, 2, 'en');
    expect(fail2.shown).toBe(true);

    // Immediately try another interstitial -> blocked by 150s cooldown
    const rapid = await adMob.tryShowInterstitial('I1_CHAPTER_TRANSITION', 1, 2, 'en');
    expect(rapid.shown).toBe(false);
    expect(adMob.getCooldownRemainingSec()).toBeGreaterThan(0);
  });

  it('respects Ad-Free IAP for interstitials while keeping Rewarded ads active', async () => {
    const modal = vi.fn(async () => true);
    const adMob = new AdMobManager(modal);
    adMob.setAdFreeInterstitials(true);

    const inter = await adMob.tryShowInterstitial('I1_CHAPTER_TRANSITION', 1, 2, 'en');
    expect(inter.shown).toBe(false);

    const rew = await adMob.showRewarded('R2_DOUBLE_SHARDS', 'hi');
    expect(rew.rewarded).toBe(true);
  });
});

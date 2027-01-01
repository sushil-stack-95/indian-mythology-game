import { AdFormat, AdPlacementId, LanguageCode } from '../types/game';

export interface AdRequestResult {
  shown: boolean;
  rewarded: boolean;
  reason?: string;
}

/**
 * AdMob-Compliant Placement & Cooldown Manager.
 * - Enforces 150s shared cooldown for Interstitials (reset by Rewarded ads too)
 * - Blocks Interstitials/Banners around Chapter 5 (Moksha) and active flight
 * - Ready to wire into @capacitor-community/admob when wrapping for Android APK
 */
export class AdMobManager {
  private lastFullScreenAdTimestamp = -999;
  private readonly interstitialCooldownSec = 150;
  private consecutiveFails = 0;
  private adFreeInterstitials = false;
  private reviveUsedThisAttempt = false;

  // Placeholder Google Test Ad Unit IDs (replace before Play Store release)
  public readonly adUnits = {
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    banner: 'ca-app-pub-3940256099942544/6300978111',
    appOpen: 'ca-app-pub-3940256099942544/9257395921'
  };

  private modalRenderer: (
    format: AdFormat,
    placement: AdPlacementId,
    lang: LanguageCode
  ) => Promise<boolean>;

  constructor(
    modalRenderer: (format: AdFormat, placement: AdPlacementId, lang: LanguageCode) => Promise<boolean>
  ) {
    this.modalRenderer = modalRenderer;
  }

  public setAdFreeInterstitials(val: boolean): void {
    this.adFreeInterstitials = val;
  }

  public resetAttemptState(): void {
    this.reviveUsedThisAttempt = false;
  }

  public registerFailure(): void {
    this.consecutiveFails++;
  }

  public resetFailures(): void {
    this.consecutiveFails = 0;
  }

  public canOfferRevive(chapterIndex: number): boolean {
    // Only Ch 2, Ch 3, Ch 4, and Endless (0) allow revive; Ch 1 & Ch 5 have no fail state
    if (chapterIndex === 1 || chapterIndex === 5) return false;
    return !this.reviveUsedThisAttempt;
  }

  public getCooldownRemainingSec(): number {
    const elapsed = performance.now() / 1000 - this.lastFullScreenAdTimestamp;
    return Math.max(0, Math.ceil(this.interstitialCooldownSec - elapsed));
  }

  public async showRewarded(
    placement: Extract<
      AdPlacementId,
      'R1_REVIVE' | 'R2_DOUBLE_SHARDS' | 'R3_SCROLL_HINT' | 'R4_PRE_BLESSING' | 'R5_DAILY_DOUBLE'
    >,
    lang: LanguageCode
  ): Promise<AdRequestResult> {
    if (placement === 'R1_REVIVE' && this.reviveUsedThisAttempt) {
      return { shown: false, rewarded: false, reason: 'Revive already used this run' };
    }

    const completed = await this.modalRenderer('rewarded', placement, lang);
    if (completed) {
      // Reset shared full-screen cooldown so an interstitial does not immediately follow
      this.lastFullScreenAdTimestamp = performance.now() / 1000;
      if (placement === 'R1_REVIVE') {
        this.reviveUsedThisAttempt = true;
      }
      return { shown: true, rewarded: true };
    }
    return { shown: true, rewarded: false, reason: 'Closed before reward earned' };
  }

  public async tryShowInterstitial(
    placement: Extract<AdPlacementId, 'I1_CHAPTER_TRANSITION' | 'I2_RETRY_COOLDOWN' | 'I3_ENDLESS_EXIT'>,
    fromChapterIndex: number,
    toChapterIndex: number | null,
    lang: LanguageCode
  ): Promise<AdRequestResult> {
    if (this.adFreeInterstitials) {
      return { shown: false, rewarded: false, reason: 'Ad-free enabled' };
    }

    // Strict Never-Ad protection around Chapter 5 (Moksha)
    if (fromChapterIndex === 5 || toChapterIndex === 5) {
      return { shown: false, rewarded: false, reason: 'Chapter 5 Moksha protected zone' };
    }

    if (placement === 'I2_RETRY_COOLDOWN' && this.consecutiveFails < 2) {
      return { shown: false, rewarded: false, reason: 'Requires 2+ consecutive fails' };
    }

    const remaining = this.getCooldownRemainingSec();
    if (remaining > 0) {
      return { shown: false, rewarded: false, reason: `Cooldown active (${remaining}s left)` };
    }

    await this.modalRenderer('interstitial', placement, lang);
    this.lastFullScreenAdTimestamp = performance.now() / 1000;
    return { shown: true, rewarded: false };
  }
}

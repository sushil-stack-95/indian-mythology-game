using System;
using UnityEngine;
// Requires Google Mobile Ads Unity Plugin:
// using GoogleMobileAds.Api;

namespace JatayuSkyGuardian.Monetization
{
    public enum AdPlacementId
    {
        R1_Revive,
        R2_DoubleShards,
        R3_ScrollHint,
        R4_PreBlessing,
        R5_DailyDouble,
        I1_ChapterTransition,
        I2_RetryCooldown,
        I3_EndlessExit
    }

    /// <summary>
    /// Enforces AdMob placement policies:
    /// - 150s shared cooldown between full-screen ads (reset by Rewarded ads too)
    /// - Zero Interstitials entering/exiting Chapter 5 (Moksha)
    /// - AudioListener & TimeScale safety around ad playback
    /// </summary>
    public class AdPlacementManager : MonoBehaviour
    {
        [Header("Policy & Cooldown Settings")]
        [SerializeField] private float interstitialCooldownSec = 150f;
        [SerializeField] private bool adFreeInterstitials;

        [Header("Test Ad Unit IDs (Android)")]
        [SerializeField] private string rewardedUnitId = "ca-app-pub-3940256099942544/5224354917";
        [SerializeField] private string interstitialUnitId = "ca-app-pub-3940256099942544/1033173712";

        private float _lastFullScreenAdTime = -999f;
        private int _consecutiveFails;
        private bool _reviveUsedThisAttempt;

        private void Awake()
        {
            DontDestroyOnLoad(gameObject);
            // MobileAds.Initialize(initStatus => { PreloadAds(); });
        }

        public void ResetAttemptState() => _reviveUsedThisAttempt = false;
        public void RegisterFailure() => _consecutiveFails++;
        public void ResetFailures() => _consecutiveFails = 0;

        public bool CanOfferRevive(int chapterIndex)
        {
            if (chapterIndex == 1 || chapterIndex == 5) return false;
            return !_reviveUsedThisAttempt;
        }

        public void ShowRewarded(AdPlacementId placement, Action<bool> onComplete)
        {
            if (placement == AdPlacementId.R1_Revive && _reviveUsedThisAttempt)
            {
                onComplete?.Invoke(false);
                return;
            }

            // Pause audio & game simulation cleanly before full-screen ad
            float prevTimeScale = Time.timeScale;
            Time.timeScale = 0f;
            AudioListener.pause = true;

            // NOTE: Replace this stub block with GoogleMobileAds RewardedAd.Show(reward => ...)
            bool rewardGranted = true;

            AudioListener.pause = false;
            Time.timeScale = prevTimeScale;

            if (rewardGranted)
            {
                _lastFullScreenAdTime = Time.realtimeSinceStartup;
                if (placement == AdPlacementId.R1_Revive)
                {
                    _reviveUsedThisAttempt = true;
                }
            }

            onComplete?.Invoke(rewardGranted);
        }

        public void TryShowInterstitial(
            AdPlacementId placement,
            int fromChapterIndex,
            int toChapterIndex,
            Action onClosed)
        {
            // Never-Ad protections: Remove Ads IAP, Chapter 5 Moksha, <2 fails on retry, or 150s cooldown
            if (adFreeInterstitials || fromChapterIndex == 5 || toChapterIndex == 5)
            {
                onClosed?.Invoke();
                return;
            }

            if (placement == AdPlacementId.I2_RetryCooldown && _consecutiveFails < 2)
            {
                onClosed?.Invoke();
                return;
            }

            if (Time.realtimeSinceStartup - _lastFullScreenAdTime < interstitialCooldownSec)
            {
                onClosed?.Invoke();
                return;
            }

            AudioListener.pause = true;
            // NOTE: Replace with GoogleMobileAds InterstitialAd.Show() and listen to OnAdFullScreenContentClosed
            _lastFullScreenAdTime = Time.realtimeSinceStartup;
            AudioListener.pause = false;

            onClosed?.Invoke();
        }
    }
}

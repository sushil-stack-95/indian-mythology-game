using UnityEngine;
using JatayuSkyGuardian.Flight;
using JatayuSkyGuardian.Monetization;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>
    /// Handles chapter state, <1.2s in-place checkpoint resets (no SceneManager.LoadScene),
    /// and coordinates with AdPlacementManager for Revive/Interstitial rules.
    /// </summary>
    public class ChapterManager : MonoBehaviour
    {
        [Header("Chapter Metadata")]
        [SerializeField] private int chapterIndex = 1; // 1..5, 0 = Endless
        [SerializeField] private bool hasNoFailState;

        [Header("Scene References")]
        [SerializeField] private AvianFlightController playerFlight;
        [SerializeField] private AdPlacementManager adManager;
        [SerializeField] private JatayuCutsceneDirector cutsceneDirector;

        private Vector3 _checkpointPos;
        private float _checkpointYaw;
        private float _playerHp = 100f;
        private float _maxHp = 100f;
        private bool _isEnded;

        /// <summary>Raised once when the chapter's final encounter is completed.</summary>
        public event System.Action ChapterCompleted;

        public bool IsEnded => _isEnded;
        public int ChapterIndex => chapterIndex;

        private void Start()
        {
            if (playerFlight != null)
            {
                _checkpointPos = playerFlight.transform.position;
                _checkpointYaw = playerFlight.transform.eulerAngles.y;
            }
            adManager?.ResetAttemptState();
        }

        public void StartChapterWithIntro(System.Action beginGameplay)
        {
            if (beginGameplay == null) return;
            if (cutsceneDirector == null) { beginGameplay.Invoke(); return; }
            cutsceneDirector.PlayChapterIntro(beginGameplay);
        }

        public void SkipChapterIntro()
        {
            cutsceneDirector?.SkipIntro();
        }

        /// <summary>Call when the final boss is defeated; unpauses gameplay and notifies progression/UI listeners.</summary>
        public void CompleteBossEncounter()
        {
            if (_isEnded) return;
            _isEnded = true;
            Time.timeScale = 1f;
            ChapterCompleted?.Invoke();
        }

        public void SaveCheckpoint(Vector3 position, float yawDeg)
        {
            _checkpointPos = position;
            _checkpointYaw = yawDeg;
        }

        public void ApplyDamage(float amount)
        {
            if (_isEnded || hasNoFailState) return;
            _playerHp = Mathf.Max(0f, _playerHp - amount);
            if (_playerHp <= 0f)
            {
                TriggerFailure();
            }
        }

        public void TriggerMountainCrash()
        {
            if (_isEnded) return;
            if (hasNoFailState)
            {
                // Ch 1 & Ch 5: Immediate safe restart from last checkpoint
                _playerHp = _maxHp;
                ResetToCheckpointInternal();
                return;
            }
            TriggerFailure();
        }

        private void TriggerFailure()
        {
            _isEnded = true;
            Time.timeScale = 0f;
            adManager?.RegisterFailure();
            // UI opens Defeat Popup offering R1 Revive (if eligible) or RetryCheckpoint()
        }

        public void ReviveWithAd()
        {
            if (adManager == null || !adManager.CanOfferRevive(chapterIndex)) return;

            adManager.ShowRewarded(AdPlacementId.R1_Revive, granted =>
            {
                if (!granted) return;
                _playerHp = _maxHp * 0.5f;
                ResetToCheckpointInternal();
            });
        }

        public void RetryFromCheckpoint()
        {
            // Gameplay must remain recoverable when ads are disabled or not configured.
            if (adManager == null)
            {
                _playerHp = _maxHp;
                ResetToCheckpointInternal();
                return;
            }

            adManager.TryShowInterstitial(
                AdPlacementId.I2_RetryCooldown,
                chapterIndex,
                chapterIndex,
                () =>
                {
                    _playerHp = _maxHp;
                    ResetToCheckpointInternal();
                });
        }

        public void GoToNextChapter(int nextChapterIndex, System.Action loadNextSceneCallback)
        {
            if (loadNextSceneCallback == null) return;

            adManager?.ResetFailures();
            if (adManager == null)
            {
                loadNextSceneCallback.Invoke();
                return;
            }

            adManager.TryShowInterstitial(
                AdPlacementId.I1_ChapterTransition,
                chapterIndex,
                nextChapterIndex,
                loadNextSceneCallback);
        }

        private void ResetToCheckpointInternal()
        {
            _isEnded = false;
            Time.timeScale = 1f;
            playerFlight?.ResetToCheckpoint(_checkpointPos, _checkpointYaw);
        }
    }
}

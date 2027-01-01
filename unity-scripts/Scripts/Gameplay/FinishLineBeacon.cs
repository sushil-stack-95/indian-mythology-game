using UnityEngine;
using UnityEngine.Events;
using JatayuSkyGuardian.Flight;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>
    /// Chapter finish gate / nest trigger with minimum challenge validation,
    /// burst VFX/SFX, clean flight freeze, and Victory Panel event hook.
    /// Attach to the Finish Gate / Nest GameObject with a Trigger Collider.
    /// </summary>
    [RequireComponent(typeof(Collider))]
    public class FinishLineBeacon : MonoBehaviour
    {
        [Header("Chapter Settings")]
        [SerializeField] private string chapterName = "Chapter 1: Pankhon Ki Udaan";
        [SerializeField] private int minimumRingsRequired = 3;
        [SerializeField] private int featherShardsReward = 120;

        [Header("Visuals & Audio")]
        [SerializeField] private ParticleSystem finishBurstVFX;
        [SerializeField] private AudioSource finishSFX;

        [Header("UI Events")]
        public UnityEvent onChapterCompleted;
        public UnityEvent onRequirementNotMet;

        private bool _isFinished;
        private int _currentRingsCollected;

        public int CurrentRingsCollected => _currentRingsCollected;
        public int MinimumRingsRequired => minimumRingsRequired;
        public int FeatherShardsReward => featherShardsReward;

        /// <summary>
        /// Call whenever Jatayu passes through a wind ring or defeats a required patrol scout.
        /// </summary>
        public void AddRingCount()
        {
            if (_isFinished) return;
            _currentRingsCollected++;
        }

        public void ResetBeacon()
        {
            _isFinished = false;
            _currentRingsCollected = 0;
        }

        private void OnTriggerEnter(Collider other)
        {
            if (_isFinished || !other.CompareTag("Player")) return;

            if (_currentRingsCollected < minimumRingsRequired)
            {
                onRequirementNotMet?.Invoke();
                return;
            }

            _isFinished = true;

            if (finishBurstVFX != null) finishBurstVFX.Play();
            if (finishSFX != null) finishSFX.Play();

            // Stop both input controller and Rigidbody momentum cleanly for Victory screen
            if (other.TryGetComponent<JatayuFlightController>(out var controller))
            {
                controller.enabled = false;
            }
            if (other.TryGetComponent<Rigidbody>(out var rb))
            {
                rb.linearVelocity = Vector3.zero;
                rb.angularVelocity = Vector3.zero;
                rb.isKinematic = true;
            }

            Debug.Log($"{chapterName} Complete! Reward: {featherShardsReward} Feather Shards");
            onChapterCompleted?.Invoke();
        }
    }
}

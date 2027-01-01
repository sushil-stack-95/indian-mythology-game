using UnityEngine;
using UnityEngine.Events;
using JatayuSkyGuardian.Flight;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Reusable aerial boss health, phase and vulnerability-window controller.</summary>
    public sealed class JatayuBossController : MonoBehaviour, IDamageable
    {
        public enum BossPhase { Dormant, PhaseOne, PhaseTwo, Vulnerable, Defeated }

        [Header("Boss Stats")]
        [SerializeField] private float maxHealth = 500f;
        [SerializeField, Range(0.1f, 1f)] private float phaseTwoHealthThreshold = 0.5f;
        [SerializeField] private float normalDamageMultiplier = 0.35f;
        [SerializeField] private float vulnerableDamageMultiplier = 1.5f;
        [SerializeField] private bool startOnAwake;

        [Header("Events")]
        [SerializeField] private UnityEvent onPhaseOne;
        [SerializeField] private UnityEvent onPhaseTwo;
        [SerializeField] private UnityEvent onVulnerable;
        [SerializeField] private UnityEvent onDefeated;

        private float health;
        private BossPhase phase;
        public float Health => health;
        public float HealthNormalized => maxHealth <= 0f ? 0f : health / maxHealth;
        public BossPhase CurrentPhase => phase;
        public bool IsDefeated => phase == BossPhase.Defeated;

        private void Awake()
        {
            health = Mathf.Max(1f, maxHealth);
            phase = BossPhase.Dormant;
            if (startOnAwake) BeginEncounter();
        }

        public void BeginEncounter()
        {
            if (phase != BossPhase.Dormant) return;
            phase = BossPhase.PhaseOne;
            onPhaseOne?.Invoke();
        }

        public void OpenVulnerabilityWindow()
        {
            if (phase == BossPhase.Dormant || phase == BossPhase.Defeated) return;
            phase = BossPhase.Vulnerable;
            onVulnerable?.Invoke();
        }

        public void CloseVulnerabilityWindow()
        {
            if (phase != BossPhase.Vulnerable) return;
            bool enteringPhaseTwo = HealthNormalized <= phaseTwoHealthThreshold;
            phase = enteringPhaseTwo ? BossPhase.PhaseTwo : BossPhase.PhaseOne;
            if (enteringPhaseTwo) onPhaseTwo?.Invoke();
        }

        public void TakeDamage(float amount)
        {
            if (phase == BossPhase.Dormant || phase == BossPhase.Defeated || amount <= 0f) return;
            float multiplier = phase == BossPhase.Vulnerable
                ? vulnerableDamageMultiplier : normalDamageMultiplier;
            health = Mathf.Max(0f, health - amount * multiplier);
            if (health <= 0f)
            {
                phase = BossPhase.Defeated;
                onDefeated?.Invoke();
                return;
            }

            if (phase != BossPhase.Vulnerable &&
                phase == BossPhase.PhaseOne &&
                HealthNormalized <= phaseTwoHealthThreshold)
            {
                phase = BossPhase.PhaseTwo;
                onPhaseTwo?.Invoke();
            }
        }

        public void ResetBoss()
        {
            health = Mathf.Max(1f, maxHealth);
            phase = BossPhase.Dormant;
        }
    }
}
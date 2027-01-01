using UnityEngine;
using UnityEngine.Events;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>UI-friendly boss health values without depending on a specific UI framework.</summary>
    public sealed class BossHealthPresenter : MonoBehaviour
    {
        [SerializeField] private JatayuBossController boss;
        [SerializeField] private UnityEvent<float> onHealthChanged;
        [SerializeField] private UnityEvent<string> onPhaseChanged;
        [SerializeField] private UnityEvent onBossDefeated;
        private float lastHealth = -1f;
        private JatayuBossController.BossPhase lastPhase;

        private void Update()
        {
            if (boss == null) return;
            if (!Mathf.Approximately(lastHealth, boss.HealthNormalized))
            {
                lastHealth = boss.HealthNormalized;
                onHealthChanged?.Invoke(lastHealth);
            }
            if (lastPhase != boss.CurrentPhase)
            {
                lastPhase = boss.CurrentPhase;
                onPhaseChanged?.Invoke(lastPhase.ToString());
                if (lastPhase == JatayuBossController.BossPhase.Defeated)
                    onBossDefeated?.Invoke();
            }
        }

        public float GetNormalizedHealth() => boss != null ? boss.HealthNormalized : 0f;
    }
}
using UnityEngine;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Connects Ravana boss events to optional UnityEvents-friendly presentation callbacks.</summary>
    public sealed class JatayuBattleEventRelay : MonoBehaviour
    {
        [SerializeField] private RavanaBossController boss;
        [SerializeField] private ChapterManager chapterManager;
        [SerializeField] private AudioSource battleAudio;
        [SerializeField] private AudioClip phaseTwoClip;
        [SerializeField] private AudioClip victoryClip;
        [SerializeField] private ParticleSystem phaseTwoVfx;
        [SerializeField] private ParticleSystem victoryVfx;
        [SerializeField] private GameObject victoryUi;

        private void OnEnable()
        {
            if (boss == null) return;
            boss.PhaseChanged += HandlePhaseChanged;
            boss.Defeated += HandleDefeated;
        }

        private void OnDisable()
        {
            if (boss == null) return;
            boss.PhaseChanged -= HandlePhaseChanged;
            boss.Defeated -= HandleDefeated;
        }

        private void HandlePhaseChanged(int phase)
        {
            if (phase != 2) return;
            if (battleAudio != null && phaseTwoClip != null) battleAudio.PlayOneShot(phaseTwoClip);
            if (phaseTwoVfx != null) phaseTwoVfx.Play();
        }

        private void HandleDefeated()
        {
            if (battleAudio != null && victoryClip != null) battleAudio.PlayOneShot(victoryClip);
            if (victoryVfx != null) victoryVfx.Play();
            if (victoryUi != null) victoryUi.SetActive(true);
            if (chapterManager != null) chapterManager.CompleteBossEncounter();
        }
    }
}
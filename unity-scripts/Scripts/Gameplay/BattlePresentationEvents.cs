using UnityEngine;
using UnityEngine.Events;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Centralized hooks for battle music, impacts, camera shake and reward presentation.</summary>
    public sealed class BattlePresentationEvents : MonoBehaviour
    {
        [SerializeField] private AudioSource musicSource;
        [SerializeField] private AudioSource effectsSource;
        [SerializeField] private AudioClip battleMusic;
        [SerializeField] private AudioClip strikeClip;
        [SerializeField] private AudioClip bossImpactClip;
        [SerializeField] private ParticleSystem strikeEffect;
        [SerializeField] private ParticleSystem bossImpactEffect;
        [SerializeField] private UnityEvent onBattlePresentationStarted;
        [SerializeField] private UnityEvent onVictoryPresentation;

        public void StartBattlePresentation()
        {
            if (musicSource != null && battleMusic != null)
            {
                musicSource.clip = battleMusic;
                musicSource.loop = true;
                musicSource.Play();
            }
            onBattlePresentationStarted?.Invoke();
        }

        public void PlayJatayuStrike()
        {
            if (effectsSource != null && strikeClip != null) effectsSource.PlayOneShot(strikeClip);
            if (strikeEffect != null) strikeEffect.Play();
        }

        public void PlayBossImpact()
        {
            if (effectsSource != null && bossImpactClip != null) effectsSource.PlayOneShot(bossImpactClip);
            if (bossImpactEffect != null) bossImpactEffect.Play();
        }

        public void StopBattleMusic()
        {
            if (musicSource != null) musicSource.Stop();
        }

        public void PresentVictory()
        {
            StopBattleMusic();
            onVictoryPresentation?.Invoke();
        }
    }
}
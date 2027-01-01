using System.Collections;
using UnityEngine;
using UnityEngine.Events;
using JatayuSkyGuardian.Flight;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Camera flyby and staged battle beats for the Jatayu versus Ravana encounter.</summary>
    public sealed class JatayuRavanaBattleSequence : MonoBehaviour
    {
        [SerializeField] private Camera battleCamera;
        [SerializeField] private Transform[] cameraBeats;
        [SerializeField] private Transform lookAtTarget;
        [SerializeField] private JatayuAnimatorBridge jatayuAnimator;
        [SerializeField] private float beatDuration = 2.2f;
        [SerializeField] private UnityEvent onBattleStarted;
        [SerializeField] private UnityEvent onJatayuStrike;
        [SerializeField] private UnityEvent onRavanaCounter;
        [SerializeField] private UnityEvent onGameplayHandoff;

        private Coroutine sequence;
        private bool skipped;

        public void PlaySequence()
        {
            if (sequence != null) StopCoroutine(sequence);
            skipped = false;
            sequence = StartCoroutine(RunSequence());
        }

        public void SkipSequence()
        {
            skipped = true;
            if (sequence != null) StopCoroutine(sequence);
            sequence = null;
            onGameplayHandoff?.Invoke();
        }

        private IEnumerator RunSequence()
        {
            onBattleStarted?.Invoke();
            if (battleCamera != null && cameraBeats != null)
            {
                foreach (Transform beat in cameraBeats)
                {
                    if (skipped) yield break;
                    if (beat == null) continue;
                    Vector3 from = battleCamera.transform.position;
                    Quaternion fromRot = battleCamera.transform.rotation;
                    Vector3 to = beat.position;
                    Vector3 look = lookAtTarget != null ? lookAtTarget.position : beat.position + beat.forward;
                    Quaternion toRot = Quaternion.LookRotation((look - to).normalized, Vector3.up);
                    float elapsed = 0f;
                    while (elapsed < beatDuration)
                    {
                        if (skipped) yield break;
                        elapsed += Time.unscaledDeltaTime;
                        float t = Mathf.Clamp01(elapsed / Mathf.Max(0.01f, beatDuration));
                        float eased = t * t * (3f - 2f * t);
                        battleCamera.transform.position = Vector3.Lerp(from, to, eased);
                        battleCamera.transform.rotation = Quaternion.Slerp(fromRot, toRot, eased);
                        yield return null;
                    }
                    battleCamera.transform.SetPositionAndRotation(to, toRot);
                    onJatayuStrike?.Invoke();
                    yield return new WaitForSecondsRealtime(0.35f);
                    onRavanaCounter?.Invoke();
                    yield return new WaitForSecondsRealtime(0.35f);
                }
            }
            sequence = null;
            onGameplayHandoff?.Invoke();
        }

        private void OnDisable()
        {
            if (sequence != null) StopCoroutine(sequence);
            sequence = null;
        }
    }
}
using System;
using System.Collections;
using UnityEngine;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Optional chapter intro flyby with smooth unscaled-time camera blend.</summary>
    public sealed class JatayuCutsceneDirector : MonoBehaviour
    {
        [SerializeField] private Camera gameplayCamera;
        [SerializeField] private Transform player;
        [SerializeField] private Transform introCameraPoint;
        [SerializeField] private Transform introLookAt;
        [SerializeField] private float introDuration = 4.5f;
        [SerializeField] private bool pauseGameplayDuringIntro = true;
        private Coroutine routine;
        private bool isPlaying;
        private Action pendingCompletion;
        public bool IsPlaying => isPlaying;

        public void PlayChapterIntro(Action onComplete = null)
        {
            if (routine != null) StopCoroutine(routine);
            pendingCompletion = onComplete;
            routine = StartCoroutine(PlayRoutine(onComplete));
        }
        public void SkipIntro()
        {
            if (routine == null) return;
            StopCoroutine(routine);
            routine = null;
            isPlaying = false;
            if (pauseGameplayDuringIntro) Time.timeScale = 1f;
            Action callback = pendingCompletion;
            pendingCompletion = null;
            callback?.Invoke();
        }
        private IEnumerator PlayRoutine(Action onComplete)
        {
            if (gameplayCamera == null || introCameraPoint == null)
            {
                onComplete?.Invoke();
                yield break;
            }
            isPlaying = true;
            float previousScale = Time.timeScale;
            if (pauseGameplayDuringIntro) Time.timeScale = 0f;
            Transform cam = gameplayCamera.transform;
            Vector3 startPos = cam.position;
            Quaternion startRot = cam.rotation;
            Vector3 endPos = introCameraPoint.position;
            Vector3 target = introLookAt != null ? introLookAt.position : (player != null ? player.position : endPos + cam.forward);
            Quaternion endRot = Quaternion.LookRotation((target - endPos).normalized, Vector3.up);
            float elapsed = 0f;
            while (elapsed < introDuration)
            {
                elapsed += Time.unscaledDeltaTime;
                float t = Mathf.Clamp01(elapsed / Mathf.Max(0.01f, introDuration));
                float smooth = t * t * (3f - 2f * t);
                cam.position = Vector3.Lerp(startPos, endPos, smooth);
                cam.rotation = Quaternion.Slerp(startRot, endRot, smooth);
                yield return null;
            }
            cam.SetPositionAndRotation(endPos, endRot);
            if (pauseGameplayDuringIntro) Time.timeScale = previousScale <= 0f ? 1f : previousScale;
            isPlaying = false;
            routine = null;
            pendingCompletion = null;
            onComplete?.Invoke();
        }
        private void OnDisable()
        {
            if (routine != null) StopCoroutine(routine);
            routine = null;
            pendingCompletion = null;
            if (pauseGameplayDuringIntro && isPlaying) Time.timeScale = 1f;
            isPlaying = false;
        }
    }
}
using System.Collections;
using UnityEngine;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Optional short camera beat for the Jatayu–Ravana encounter; gameplay camera is restored at the end.</summary>
    public sealed class JatayuBattleCameraDirector : MonoBehaviour
    {
        [SerializeField] private Camera battleCamera;
        [SerializeField] private Transform[] cameraBeats;
        [SerializeField, Min(0.2f)] private float secondsPerBeat = 1.6f;
        [SerializeField] private Transform lookTarget;
        [SerializeField] private bool playOnStart;
        private Coroutine sequence;
        private Vector3 savedPosition;
        private Quaternion savedRotation;

        private void Start()
        {
            if (playOnStart) Play();
        }

        public void Play()
        {
            if (battleCamera == null || cameraBeats == null || cameraBeats.Length == 0) return;
            if (sequence != null) StopCoroutine(sequence);
            sequence = StartCoroutine(PlaySequence());
        }

        public void Skip()
        {
            if (sequence == null) return;
            StopCoroutine(sequence);
            RestoreCamera();
            sequence = null;
        }

        private IEnumerator PlaySequence()
        {
            Transform cam = battleCamera.transform;
            savedPosition = cam.position;
            savedRotation = cam.rotation;
            foreach (Transform beat in cameraBeats)
            {
                if (beat == null) continue;
                Vector3 fromPosition = cam.position;
                Quaternion fromRotation = cam.rotation;
                Quaternion targetRotation = lookTarget != null
                    ? Quaternion.LookRotation((lookTarget.position - beat.position).normalized, Vector3.up)
                    : beat.rotation;
                float elapsed = 0f;
                while (elapsed < secondsPerBeat)
                {
                    elapsed += Time.unscaledDeltaTime;
                    float t = Mathf.SmoothStep(0f, 1f, Mathf.Clamp01(elapsed / secondsPerBeat));
                    cam.position = Vector3.Lerp(fromPosition, beat.position, t);
                    cam.rotation = Quaternion.Slerp(fromRotation, targetRotation, t);
                    yield return null;
                }
            }
            RestoreCamera();
            sequence = null;
        }

        private void RestoreCamera()
        {
            if (battleCamera == null) return;
            battleCamera.transform.SetPositionAndRotation(savedPosition, savedRotation);
        }

        private void OnDisable()
        {
            if (sequence != null) StopCoroutine(sequence);
            sequence = null;
            RestoreCamera();
        }
    }
}
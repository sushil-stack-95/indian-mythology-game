using UnityEngine;
using Unity.Cinemachine;
using JatayuSkyGuardian.Flight;

namespace JatayuSkyGuardian.Camera
{
    public enum CameraPresetState
    {
        Chase,
        DiveWing,
        SideStory,
        BossLockOn
    }

    /// <summary>
    /// Cinemachine 3 Dynamic Camera State Machine:
    /// Swaps priorities between CM_Chase, CM_DiveWing, CM_SideStory, and CM_BossLockOn
    /// while scaling FOV smoothly with airspeed.
    /// </summary>
    public class JatayuCameraRig : MonoBehaviour
    {
        [Header("Cinemachine 3 Cameras")]
        [SerializeField] private CinemachineCamera cmChase;
        [SerializeField] private CinemachineCamera cmDiveWing;
        [SerializeField] private CinemachineCamera cmSideStory;
        [SerializeField] private CinemachineCamera cmBossLockOn;

        [Header("References")]
        [SerializeField] private AvianFlightController flightController;

        [Header("FOV Scaling")]
        [SerializeField] private float minCruiseFov = 62f;
        [SerializeField] private float maxDiveFov = 84f;

        private CameraPresetState _forcedPreset = CameraPresetState.Chase;
        private bool _overrideActive;

        public void SetStoryOverride(CameraPresetState preset, bool active)
        {
            _forcedPreset = preset;
            _overrideActive = active;
        }

        private void LateUpdate()
        {
            if (flightController == null) return;

            CameraPresetState activeState = _overrideActive
                ? _forcedPreset
                : (flightController.IsDiving ? CameraPresetState.DiveWing : CameraPresetState.Chase);

            SetPriority(cmChase, activeState == CameraPresetState.Chase ? 20 : 10);
            SetPriority(cmDiveWing, activeState == CameraPresetState.DiveWing ? 20 : 10);
            SetPriority(cmSideStory, activeState == CameraPresetState.SideStory ? 20 : 10);
            SetPriority(cmBossLockOn, activeState == CameraPresetState.BossLockOn ? 20 : 10);

            if (cmChase != null)
            {
                float speedNorm = Mathf.Clamp01((flightController.ForwardSpeed - 18f) / 28f);
                float targetFov = Mathf.Lerp(minCruiseFov, maxDiveFov, speedNorm);
                var lens = cmChase.Lens;
                lens.FieldOfView = Mathf.Lerp(lens.FieldOfView, targetFov, Time.deltaTime * 5f);
                cmChase.Lens = lens;
            }
        }

        private static void SetPriority(CinemachineCamera cam, int priority)
        {
            if (cam != null) cam.Priority.Value = priority;
        }
    }
}

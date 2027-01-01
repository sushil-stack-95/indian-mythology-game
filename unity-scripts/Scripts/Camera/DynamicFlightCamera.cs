using UnityEngine;
using Unity.Cinemachine;
using JatayuSkyGuardian.Flight;
using JatayuSkyGuardian.Input;

namespace JatayuSkyGuardian.Camera
{
    /// <summary>
    /// Cinemachine 3 dynamic flight camera controller.
    /// Supports both child cameraTarget look rotation (LockToTarget) and
    /// CinemachineFollow / CinemachineOrbitalFollow pullback + FOV scaling during dives & boosts.
    /// </summary>
    public class DynamicFlightCamera : MonoBehaviour
    {
        [Header("Core References")]
        [SerializeField] private CinemachineCamera vCam;
        [SerializeField] private JatayuFlightController player;
        [SerializeField] private DualThumbMobileInput input;
        [SerializeField] private Transform cameraTarget; // Child transform placed slightly above Jatayu's back

        [Header("Dynamic FOV & Pullback")]
        [SerializeField] private float fovLerpSpeed = 4.5f;
        [SerializeField] private float boostExtraFov = 4f;
        [SerializeField] private Vector3 cruiseFollowOffset = new Vector3(0f, 2.3f, -8.5f);
        [SerializeField] private Vector3 diveFollowOffset = new Vector3(0f, 1.8f, -11.5f);
        [SerializeField] private Vector3 boostFollowOffset = new Vector3(0f, 2.0f, -13.0f);
        [SerializeField] private float offsetLerpSpeed = 6f;

        [Header("Right-Thumb Camera Look")]
        [SerializeField] private float maxLookAngle = 40f;
        [SerializeField] private float maxPitchAngle = 25f;
        [SerializeField] private float recenterDelaySec = 0.75f;
        [SerializeField] private float recenterSpeed = 2.8f;

        private CinemachineFollow _follow;
        private CinemachineOrbitalFollow _orbitalFollow;
        private float _lookYawOffset;
        private float _lookPitchOffset;
        private float _idleLookTimer;

        private void Awake()
        {
            if (vCam == null)
            {
                vCam = GetComponent<CinemachineCamera>();
            }
            if (vCam != null)
            {
                _follow = vCam.GetComponent<CinemachineFollow>();
                _orbitalFollow = vCam.GetComponent<CinemachineOrbitalFollow>();
            }
        }

        private void LateUpdate()
        {
            if (vCam == null || player == null || input == null) return;

            float dt = Time.deltaTime;
            bool divingOrBoosting = input.IsDiving || player.IsBoosting;

            // 1. Dynamic FOV scaling (reads player.BaseFov / BoostFov from FlightTuningSO or fallback)
            float targetFOV = divingOrBoosting
                ? player.BoostFov + (player.IsBoosting ? boostExtraFov : 0f)
                : Mathf.Lerp(player.BaseFov, player.BoostFov, player.SpeedNormalized * 0.6f);

            LensSettings lens = vCam.Lens;
            lens.FieldOfView = Mathf.Lerp(lens.FieldOfView, targetFOV, dt * fovLerpSpeed);
            vCam.Lens = lens;

            // 2. Physical camera pullback on CinemachineFollow / CinemachineOrbitalFollow
            if (_follow != null)
            {
                Vector3 targetOffset = player.IsBoosting
                    ? boostFollowOffset
                    : (input.IsDiving ? diveFollowOffset : Vector3.Lerp(cruiseFollowOffset, diveFollowOffset, player.SpeedNormalized * 0.45f));
                _follow.FollowOffset = Vector3.Lerp(_follow.FollowOffset, targetOffset, dt * offsetLerpSpeed);
            }
            else if (_orbitalFollow != null)
            {
                float targetRadius = player.IsBoosting ? 13.4f : (input.IsDiving ? 11.8f : 8.8f);
                _orbitalFollow.Radius = Mathf.Lerp(_orbitalFollow.Radius, targetRadius, dt * offsetLerpSpeed);
            }

            // 3. Right-thumb camera look offset on cameraTarget (only recenters after finger lifts)
            if (cameraTarget != null)
            {
                if (input.IsCameraDragging)
                {
                    _idleLookTimer = 0f;
                    _lookYawOffset = Mathf.Clamp(_lookYawOffset + input.CameraDelta.x, -maxLookAngle, maxLookAngle);
                    _lookPitchOffset = Mathf.Clamp(_lookPitchOffset - input.CameraDelta.y, -maxPitchAngle, maxPitchAngle);
                }
                else
                {
                    _idleLookTimer += dt;
                    if (_idleLookTimer >= recenterDelaySec)
                    {
                        _lookYawOffset = Mathf.Lerp(_lookYawOffset, 0f, dt * recenterSpeed);
                        _lookPitchOffset = Mathf.Lerp(_lookPitchOffset, 0f, dt * recenterSpeed);
                    }
                }

                cameraTarget.localRotation = Quaternion.Euler(_lookPitchOffset, _lookYawOffset, 0f);
            }
        }
    }
}

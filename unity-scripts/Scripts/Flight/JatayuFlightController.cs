using UnityEngine;
using JatayuSkyGuardian.Core;
using JatayuSkyGuardian.Input;

namespace JatayuSkyGuardian.Flight
{
    /// <summary>
    /// Modular 3D mobile flight controller for Jatayu (and future avian/aerial heroes).
    /// Drives Rigidbody aerodynamics with smooth bank-to-turn physics, forward glide momentum,
    /// updraft thermal boosts, Sun Dive energy conversion, and exact Animator hooks.
    /// </summary>
    [RequireComponent(typeof(Rigidbody))]
    public class JatayuFlightController : MonoBehaviour
    {
        [Header("Modular Character & Input References")]
        [SerializeField] private CharacterVariantSO activeCharacter;
        [SerializeField] private DualThumbMobileInput mobileInput;
        [SerializeField] private Animator animator;
        [SerializeField] private JatayuAnimatorBridge animatorBridge;
        [SerializeField] private Transform visualModelRoot;

        [Header("Default Flight Envelope (Used if no CharacterVariantSO assigned)")]
        [SerializeField] private float minSpeed = 8.5f;
        [SerializeField] private float cruiseSpeed = 24f;
        [SerializeField] private float maxSpeed = 48f;
        [SerializeField] private float effectiveGravity = -6.8f;

        [Header("Banking, Pitch & Glide Momentum")]
        [SerializeField] private float pitchRateDeg = 78f;
        [SerializeField] private float maxBankAngleDeg = 55f;
        [SerializeField] private float yawFromBankRateDeg = 56f;
        [SerializeField] private float bankLerpSpeed = 6.5f;
        [SerializeField] private float autoLevelSpeed = 5f;
        [SerializeField] private float diveAcceleration = 30f;
        [SerializeField] private float climbBleedFactor = 1.15f;
        [SerializeField] private float baseDrag = 0.013f;
        [SerializeField] private float inducedDragFactor = 0.0075f;
        [SerializeField] private float velocityAlignRate = 7f;

        [Header("Ability Impulses & Cooldowns")]
        [SerializeField] private float flapForwardImpulse = 7.5f;
        [SerializeField] private float flapUpwardImpulse = 5.8f;
        [SerializeField] private int maxFlapCharges = 4;
        [SerializeField] private float flapRechargeSec = 2f;
        [SerializeField] private float glideBoostImpulse = 16f;
        [SerializeField] private float glideBoostDurationSec = 1.35f;
        [SerializeField] private float wingGustCooldownSec = 2.5f;

        [Header("Corridor & Altitude Cushions")]
        [SerializeField] private float corridorHalfWidth = 95f;
        [SerializeField] private float floorAltitudeY = 6f;
        [SerializeField] private float ceilingAltitudeY = 180f;

        // Cached Animator Hashes
        private static readonly int SpeedHash = Animator.StringToHash("Speed");
        private static readonly int IsGlidingHash = Animator.StringToHash("IsGliding");
        private static readonly int IsDivingHash = Animator.StringToHash("IsDiving");
        private static readonly int FlapTriggerHash = Animator.StringToHash("FlapTrigger");

        private Rigidbody _rb;
        private float _pitchDeg;
        private float _yawDeg;
        private float _rollDeg;
        private int _flapCharges;
        private float _flapRechargeTimer;
        private float _glideBoostTimer;
        private float _wingGustCooldownTimer;

        public FlightTuningSO data => activeCharacter != null ? activeCharacter.flightTuning : null;
        public float BaseFov => data != null ? data.baseFOV : 62f;
        public float BoostFov => data != null ? data.boostFOV : 82f;
        public float ForwardSpeed { get; private set; }
        public float SpeedNormalized => Mathf.InverseLerp(minSpeed, maxSpeed, ForwardSpeed);
        public bool IsGliding { get; private set; }
        public bool IsDiving { get; private set; }
        public bool IsBoosting => _glideBoostTimer > 0f;
        public int FlapCharges => _flapCharges;

        public event System.Action OnWingGustTriggered;
        public event System.Action OnGlideBoostTriggered;
        public event System.Action OnMountainCrashed;

        private void Awake()
        {
            _rb = GetComponent<Rigidbody>();
            _rb.useGravity = false;
            _rb.linearDamping = 0f;
            _rb.angularDamping = 0f;
            _rb.interpolation = RigidbodyInterpolation.Interpolate;

            if (activeCharacter != null)
            {
                ApplyCharacterVariant(activeCharacter);
            }
            else
            {
                _flapCharges = maxFlapCharges;
            }
        }

        private void Start()
        {
            _yawDeg = transform.eulerAngles.y;
            _rb.linearVelocity = transform.forward * cruiseSpeed;
        }

        private void OnEnable()
        {
            if (mobileInput != null)
            {
                mobileInput.OnFlapPressed += HandleFlap;
                mobileInput.OnGlideBoostPressed += HandleGlideBoost;
                mobileInput.OnWingGustPressed += HandleWingGust;
            }
        }

        private void OnDisable()
        {
            if (mobileInput != null)
            {
                mobileInput.OnFlapPressed -= HandleFlap;
                mobileInput.OnGlideBoostPressed -= HandleGlideBoost;
                mobileInput.OnWingGustPressed -= HandleWingGust;
            }
        }

        /// <summary>
        /// Plug-and-play hook to swap Jatayu age stages or future characters (Hanuman, Garuda, Sampati).
        /// </summary>
        public void ApplyCharacterVariant(CharacterVariantSO variant)
        {
            activeCharacter = variant;
            if (variant == null) return;

            if (visualModelRoot != null)
            {
                visualModelRoot.localScale = Vector3.one * variant.modelScale;
            }
            if (animator != null && variant.animatorOverride != null)
            {
                animator.runtimeAnimatorController = variant.animatorOverride;
                if (animatorBridge != null) animatorBridge.SetAnimator(animator);
            }
            if (variant.flightTuning != null)
            {
                FlightTuningSO t = variant.flightTuning;
                minSpeed = t.vMin;
                cruiseSpeed = t.vCruise;
                maxSpeed = t.vMax;
                effectiveGravity = t.gravityEffective;
                diveAcceleration = t.diveAcceleration;
                climbBleedFactor = t.climbBleedFactor;
                baseDrag = t.baseDrag;
                inducedDragFactor = t.inducedDragMultiplier;
                velocityAlignRate = t.velocityAlignRate;
                pitchRateDeg = t.pitchSpeed;
                maxBankAngleDeg = t.maxBankAngleDeg;
                yawFromBankRateDeg = t.yawFromBankDegPerSec;
                autoLevelSpeed = t.autoLevelSpeed;
                maxFlapCharges = t.maxFlapCharges;
                flapRechargeSec = t.flapRechargeSec;
                flapForwardImpulse = t.flapImpulse * 0.72f;
                flapUpwardImpulse = t.flapImpulse * 0.52f;
            }

            _flapCharges = maxFlapCharges;
        }

        public void ResetToCheckpoint(Vector3 position, float yawDeg)
        {
            _pitchDeg = 0f;
            _yawDeg = yawDeg;
            _rollDeg = 0f;
            _glideBoostTimer = 0f;
            _wingGustCooldownTimer = 0f;
            _flapCharges = maxFlapCharges;

            transform.SetPositionAndRotation(position, Quaternion.Euler(0f, yawDeg, 0f));
            _rb.linearVelocity = transform.forward * cruiseSpeed;
            _rb.angularVelocity = Vector3.zero;
        }

        /// <summary>
        /// Called by thermal updraft trigger volumes or level wind columns to lift and center Jatayu.
        /// </summary>
        public void ApplyThermalUpdraft(Vector3 thermalCenterWorld, float upwardAccel, float radialPullStrength)
        {
            Vector3 toCenter = thermalCenterWorld - transform.position;
            toCenter.y = 0f;
            Vector3 force = Vector3.up * upwardAccel + toCenter * radialPullStrength;
            _rb.AddForce(force, ForceMode.Acceleration);
        }

        private void OnTriggerStay(Collider other)
        {
            if (other.TryGetComponent<ThermalUpdraftVolume>(out var thermal))
            {
                ApplyThermalUpdraft(thermal.transform.position, thermal.UpwardAcceleration, thermal.CenterPullStrength);
            }
        }

        private void OnCollisionEnter(Collision collision)
        {
            if (collision.gameObject.CompareTag("Mountain") || collision.gameObject.CompareTag("Obstacle"))
            {
                OnMountainCrashed?.Invoke();
            }
        }

        public void HandleFlap()
        {
            if (_flapCharges <= 0) return;

            _flapCharges--;
            Vector3 impulse = transform.forward * flapForwardImpulse + Vector3.up * flapUpwardImpulse;
            _rb.AddForce(impulse, ForceMode.VelocityChange);

            if (animatorBridge != null) animatorBridge.TriggerFlap();
            else if (animator != null) animator.SetTrigger(FlapTriggerHash);
        }

        public void HandleGlideBoost()
        {
            if (_glideBoostTimer > 0f) return;

            _glideBoostTimer = glideBoostDurationSec;
            _rb.AddForce(transform.forward * glideBoostImpulse, ForceMode.VelocityChange);

            if (animatorBridge != null) animatorBridge.TriggerFlap();
            else if (animator != null) animator.SetTrigger(FlapTriggerHash);
            OnGlideBoostTriggered?.Invoke();
        }

        public void HandleWingGust()
        {
            if (_wingGustCooldownTimer > 0f) return;

            _wingGustCooldownTimer = wingGustCooldownSec;
            OnWingGustTriggered?.Invoke();
        }

        private void FixedUpdate()
        {
            float dt = Time.fixedDeltaTime;

            UpdateCooldownsAndRegen(dt);
            UpdateFlightOrientation(dt);
            ApplyAerodynamicForces(dt);
            ApplyBoundaryCushions(dt);
            UpdateAnimatorHooks();
        }

        private void UpdateCooldownsAndRegen(float dt)
        {
            if (_glideBoostTimer > 0f)
            {
                _glideBoostTimer = Mathf.Max(0f, _glideBoostTimer - dt);
            }
            if (_wingGustCooldownTimer > 0f)
            {
                _wingGustCooldownTimer = Mathf.Max(0f, _wingGustCooldownTimer - dt);
            }

            if (_flapCharges < maxFlapCharges)
            {
                _flapRechargeTimer += dt;
                if (_flapRechargeTimer >= flapRechargeSec)
                {
                    _flapRechargeTimer = 0f;
                    _flapCharges++;
                }
            }
            else
            {
                _flapRechargeTimer = 0f;
            }
        }

        private void UpdateFlightOrientation(float dt)
        {
            Vector2 steer = mobileInput != null ? mobileInput.SteeringInput : Vector2.zero;
            IsDiving = mobileInput != null && mobileInput.IsSunDiving;

            // Pitch control + dive bias
            float diveBias = IsDiving ? -26f : 0f;
            _pitchDeg = Mathf.Clamp(_pitchDeg + (steer.y * pitchRateDeg + diveBias) * dt, -65f, 55f);
            if (Mathf.Abs(steer.y) < 0.05f && !IsDiving)
            {
                _pitchDeg = Mathf.Lerp(_pitchDeg, -2f, dt * 0.85f);
            }

            // Smooth banking roll & bank-to-yaw coupling
            float targetRoll = -steer.x * maxBankAngleDeg;
            _rollDeg = Mathf.Abs(steer.x) > 0.05f
                ? Mathf.Lerp(_rollDeg, targetRoll, dt * bankLerpSpeed)
                : Mathf.Lerp(_rollDeg, 0f, dt * autoLevelSpeed);

            float bankSin = Mathf.Sin(-_rollDeg * Mathf.Deg2Rad);
            _yawDeg += bankSin * yawFromBankRateDeg * dt;

            // Soft Wind-Wall boundary turnback
            if (Mathf.Abs(transform.position.x) > corridorHalfWidth)
            {
                float sign = Mathf.Sign(transform.position.x);
                _yawDeg = Mathf.Lerp(_yawDeg, sign > 0f ? -25f : 25f, dt * 2.2f);
                _rb.AddForce(Vector3.right * (-sign * 18f), ForceMode.Acceleration);
            }

            Quaternion rot = Quaternion.Euler(-_pitchDeg, _yawDeg, _rollDeg);
            _rb.MoveRotation(rot);
        }

        private void ApplyAerodynamicForces(float dt)
        {
            Vector3 fwd = transform.forward;
            Vector3 up = transform.up;
            Vector3 vel = _rb.linearVelocity;
            float speed = vel.magnitude;
            ForwardSpeed = Mathf.Max(0f, Vector3.Dot(vel, fwd));

            bool isStalling = ForwardSpeed < minSpeed;
            if (isStalling)
            {
                _pitchDeg = Mathf.Lerp(_pitchDeg, -18f, dt * 2.4f);
            }

            // Speed-squared Lift vs Effective Gravity
            Vector3 velDir = speed > 0.01f ? vel / speed : fwd;
            float aoaFactor = Mathf.Clamp01(Vector3.Dot(fwd, velDir) * 0.5f + 0.5f);
            float cruiseLift = Mathf.Abs(effectiveGravity);
            float kLift = cruiseLift / (cruiseSpeed * cruiseSpeed * 0.95f);
            float rawLift = kLift * ForwardSpeed * ForwardSpeed * aoaFactor;
            float liftAccel = isStalling ? rawLift * 0.25f : Mathf.Min(cruiseLift * 1.45f, rawLift);

            _rb.AddForce(up * liftAccel + Vector3.up * effectiveGravity, ForceMode.Acceleration);

            // Sun Dive kinetic energy gain
            float diveDot = Mathf.Max(0f, Vector3.Dot(fwd, Vector3.down));
            if (diveDot > 0.02f || IsDiving)
            {
                float mult = IsDiving ? 1.35f : 1f;
                _rb.AddForce(fwd * (Mathf.Max(0.25f, diveDot) * diveAcceleration * mult), ForceMode.Acceleration);
            }

            // Climb speed bleed (energy conservation)
            if (_rb.linearVelocity.y > 0.5f && speed > minSpeed)
            {
                float bleed = _rb.linearVelocity.y * climbBleedFactor * dt;
                float clamped = Mathf.Max(minSpeed, speed - bleed);
                _rb.linearVelocity = _rb.linearVelocity.normalized * clamped;
            }

            // Quadratic aerodynamic drag
            float bankRad = Mathf.Abs(_rollDeg * Mathf.Deg2Rad);
            float dragMag = (baseDrag + bankRad * inducedDragFactor) * _rb.linearVelocity.sqrMagnitude * 0.015f;
            if (speed > 0.1f)
            {
                _rb.AddForce(-velDir * dragMag, ForceMode.Acceleration);
            }

            // Anti-drift velocity alignment toward beak direction
            float capSpeed = IsBoosting ? maxSpeed * 1.15f : maxSpeed;
            float targetMag = Mathf.Clamp(_rb.linearVelocity.magnitude, minSpeed * 0.85f, capSpeed);
            Vector3 targetVel = fwd * targetMag;
            float alignAlpha = Mathf.Clamp01(velocityAlignRate * Mathf.Clamp(ForwardSpeed / cruiseSpeed, 0.35f, 1.2f) * dt);
            _rb.linearVelocity = Vector3.Lerp(_rb.linearVelocity, targetVel, alignAlpha);

            IsGliding = !IsDiving && ForwardSpeed >= minSpeed;
        }

        private void ApplyBoundaryCushions(float dt)
        {
            Vector3 pos = transform.position;
            if (pos.y < floorAltitudeY)
            {
                pos.y = floorAltitudeY;
                transform.position = pos;
                if (_rb.linearVelocity.y < 0f)
                {
                    Vector3 v = _rb.linearVelocity;
                    v.y = Mathf.Abs(v.y) * 0.25f + 2.5f;
                    _rb.linearVelocity = v;
                }
                _pitchDeg = Mathf.Max(_pitchDeg, 6f);
            }
            else if (pos.y > ceilingAltitudeY)
            {
                pos.y = ceilingAltitudeY;
                transform.position = pos;
                if (_rb.linearVelocity.y > 0f)
                {
                    Vector3 v = _rb.linearVelocity;
                    v.y *= 0.2f;
                    _rb.linearVelocity = v;
                }
                _pitchDeg = Mathf.Min(_pitchDeg, -8f);
            }
        }

        private void UpdateAnimatorHooks()
        {
            if (animatorBridge != null)
            {
                animatorBridge.SetFlightState(ForwardSpeed, IsGliding, IsDiving);
                return;
            }

            if (animator == null) return;
            animator.SetFloat(SpeedHash, ForwardSpeed);
            animator.SetBool(IsGlidingHash, IsGliding);
            animator.SetBool(IsDivingHash, IsDiving);
        }
    }

    /// <summary>
    /// Optional component placed on scene thermal wind volumes (no primitive spawning).
    /// </summary>
    public class ThermalUpdraftVolume : MonoBehaviour
    {
        public float UpwardAcceleration = 18f;
        public float CenterPullStrength = 1.5f;
    }
}

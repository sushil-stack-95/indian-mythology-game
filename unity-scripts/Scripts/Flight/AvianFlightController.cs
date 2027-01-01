using UnityEngine;
using JatayuSkyGuardian.Core;
using JatayuSkyGuardian.Input;

namespace JatayuSkyGuardian.Flight
{
    [RequireComponent(typeof(Rigidbody))]
    public class AvianFlightController : MonoBehaviour
    {
        [Header("References")]
        [SerializeField] private CharacterVariantSO activeCharacter;
        [SerializeField] private TwoInputFlightControls controls;
        [SerializeField] private Transform visualModelRoot;
        [SerializeField] private Animator animator;
        [SerializeField] private JatayuAnimatorBridge animatorBridge;

        [Header("Playable Corridor Bounds")]
        [SerializeField] private float corridorHalfWidth = 95f;
        [SerializeField] private float floorY = 6f;
        [SerializeField] private float ceilingY = 180f;

        private Rigidbody _rb;
        private float _pitchDeg;
        private float _yawDeg;
        private float _rollDeg;
        private int _flapCharges;
        private float _flapRechargeTimer;

        public float ForwardSpeed { get; private set; }
        public float SolarCharge { get; private set; }
        public bool IsDiving { get; private set; }
        public bool InBoundaryWind { get; private set; }
        public int FlapCharges => _flapCharges;

        private void Awake()
        {
            _rb = GetComponent<Rigidbody>();
            _rb.useGravity = false;
            _rb.linearDamping = 0f;
            _rb.interpolation = RigidbodyInterpolation.Interpolate;
            ApplyCharacter(activeCharacter);
        }

        public void ApplyCharacter(CharacterVariantSO variant)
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
            _flapCharges = variant.flightTuning != null ? variant.flightTuning.maxFlapCharges : 4;
        }

        public void ResetToCheckpoint(Vector3 position, float yawDeg)
        {
            _pitchDeg = 0f;
            _yawDeg = yawDeg;
            _rollDeg = 0f;
            SolarCharge = 0f;
            transform.SetPositionAndRotation(position, Quaternion.Euler(0f, yawDeg, 0f));

            float cruise = activeCharacter != null && activeCharacter.flightTuning != null
                ? activeCharacter.flightTuning.vCruise
                : 20f;
            _rb.linearVelocity = transform.forward * cruise;
            _rb.angularVelocity = Vector3.zero;
            // Checkpoint resets can happen before a character variant is assigned.
            _flapCharges = activeCharacter != null && activeCharacter.flightTuning != null
                ? activeCharacter.flightTuning.maxFlapCharges
                : 4;
            _flapRechargeTimer = 0f;
        }

        public void AddBoostImpulse(Vector3 worldDirection, float strength, bool refillFlap = false)
        {
            _rb.AddForce(worldDirection.normalized * strength, ForceMode.VelocityChange);
            if (refillFlap && activeCharacter != null && activeCharacter.flightTuning != null)
            {
                _flapCharges = Mathf.Min(activeCharacter.flightTuning.maxFlapCharges, _flapCharges + 1);
            }
        }

        public void ApplyThermalUpdraft(float upwardAccel, Vector3 pullToCenter, float dt)
        {
            _rb.AddForce(Vector3.up * upwardAccel + pullToCenter, ForceMode.Acceleration);
        }

        private void FixedUpdate()
        {
            if (activeCharacter == null || activeCharacter.flightTuning == null || controls == null)
                return;

            FlightTuningSO t = activeCharacter.flightTuning;
            float dt = Time.fixedDeltaTime;

            // 1. Flap charge regen & tap impulse
            if (_flapCharges < t.maxFlapCharges)
            {
                _flapRechargeTimer += dt;
                if (_flapRechargeTimer >= t.flapRechargeSec)
                {
                    _flapRechargeTimer = 0f;
                    _flapCharges++;
                }
            }

            if (controls.ConsumeFlapTrigger() && _flapCharges > 0)
            {
                _flapCharges--;
                _rb.AddForce(transform.forward * (t.flapImpulse * 0.72f) + Vector3.up * (t.flapImpulse * 0.52f), ForceMode.VelocityChange);
                if (animatorBridge != null) animatorBridge.TriggerFlap();
                else if (animator != null) animator.SetTrigger("Flap");
            }

            // 2. Pitch, Roll & Bank-to-Turn Coupling
            IsDiving = controls.IsHoldingDive;
            float diveBias = IsDiving ? -26f : 0f;
            float steerY = controls.SteerInput.y;
            float steerX = controls.SteerInput.x;

            _pitchDeg = Mathf.Clamp(_pitchDeg + (steerY * t.pitchSpeed + diveBias) * dt, -65f, 55f);
            if (Mathf.Abs(steerY) < 0.05f && !IsDiving)
            {
                _pitchDeg = Mathf.Lerp(_pitchDeg, -2f, dt * 0.85f);
            }

            float targetRoll = -steerX * t.maxBankAngleDeg;
            _rollDeg = Mathf.Abs(steerX) > 0.05f
                ? Mathf.Lerp(_rollDeg, targetRoll, dt * 6.5f)
                : Mathf.Lerp(_rollDeg, 0f, dt * t.autoLevelSpeed);

            float bankSin = Mathf.Sin(-_rollDeg * Mathf.Deg2Rad);
            _yawDeg += bankSin * t.yawFromBankDegPerSec * dt;

            // 3. Soft Wind-Wall Boundary Pushback (no instant-death walls)
            if (Mathf.Abs(transform.position.x) > corridorHalfWidth)
            {
                InBoundaryWind = true;
                float sign = Mathf.Sign(transform.position.x);
                _yawDeg = Mathf.Lerp(_yawDeg, sign > 0 ? -25f : 25f, dt * 2.2f);
                _rb.AddForce(Vector3.right * (-sign * 18f), ForceMode.Acceleration);
            }
            else
            {
                InBoundaryWind = false;
            }

            Quaternion rot = Quaternion.Euler(-_pitchDeg, _yawDeg, _rollDeg);
            _rb.MoveRotation(rot);

            Vector3 fwd = rot * Vector3.forward;
            Vector3 up = rot * Vector3.up;
            Vector3 vel = _rb.linearVelocity;
            float speed = vel.magnitude;
            ForwardSpeed = Mathf.Max(0f, Vector3.Dot(vel, fwd));

            // 4. Stall threshold recovery
            bool stalling = ForwardSpeed < t.vMin;
            if (stalling)
            {
                _pitchDeg = Mathf.Lerp(_pitchDeg, -18f, dt * 2.4f);
            }

            // 5. Lift, Gravity & Energy Conservation
            Vector3 velDir = speed > 0.01f ? vel / speed : fwd;
            float aoaFactor = Mathf.Clamp01(Vector3.Dot(fwd, velDir) * 0.5f + 0.5f);
            float cruiseLift = Mathf.Abs(t.gravityEffective);
            float kLift = cruiseLift / (t.vCruise * t.vCruise * 0.95f);
            float rawLift = kLift * ForwardSpeed * ForwardSpeed * aoaFactor;
            float liftAccel = stalling ? rawLift * 0.25f : Mathf.Min(cruiseLift * 1.45f, rawLift);

            _rb.AddForce(up * liftAccel + Vector3.up * t.gravityEffective, ForceMode.Acceleration);

            // Dive acceleration + Solar charge
            float diveDot = Mathf.Max(0f, Vector3.Dot(fwd, Vector3.down));
            if (diveDot > 0.02f || IsDiving)
            {
                float mult = IsDiving ? 1.35f : 1.0f;
                _rb.AddForce(fwd * (Mathf.Max(0.25f, diveDot) * t.diveAcceleration * mult), ForceMode.Acceleration);
                if (IsDiving) SolarCharge = Mathf.Min(1f, SolarCharge + dt * 0.75f);
            }
            else
            {
                SolarCharge = Mathf.Max(0f, SolarCharge - dt * 0.5f);
            }

            // Climb speed bleed
            if (_rb.linearVelocity.y > 0.5f && speed > t.vMin)
            {
                float bleed = _rb.linearVelocity.y * t.climbBleedFactor * dt;
                float clamped = Mathf.Max(t.vMin, speed - bleed);
                _rb.linearVelocity = _rb.linearVelocity.normalized * clamped;
            }

            // Quadratic drag
            float bankRad = Mathf.Abs(_rollDeg * Mathf.Deg2Rad);
            float dragMag = (t.baseDrag + bankRad * t.inducedDragMultiplier) * _rb.linearVelocity.sqrMagnitude * 0.015f;
            if (speed > 0.1f)
            {
                _rb.AddForce(-velDir * dragMag, ForceMode.Acceleration);
            }

            // 6. Anti-drift velocity alignment
            float targetMag = Mathf.Clamp(_rb.linearVelocity.magnitude, t.vMin * 0.85f, t.vMax);
            Vector3 targetVel = fwd * targetMag;
            float alignAlpha = Mathf.Clamp01(t.velocityAlignRate * Mathf.Clamp(ForwardSpeed / t.vCruise, 0.35f, 1.2f) * dt);
            _rb.linearVelocity = Vector3.Lerp(_rb.linearVelocity, targetVel, alignAlpha);

            // 7. Floor & Ceiling Cushion
            Vector3 pos = transform.position;
            if (pos.y < floorY)
            {
                pos.y = floorY;
                transform.position = pos;
                _pitchDeg = Mathf.Max(_pitchDeg, 6f);
            }
            else if (pos.y > ceilingY)
            {
                pos.y = ceilingY;
                transform.position = pos;
                _pitchDeg = Mathf.Min(_pitchDeg, -8f);
            }

            if (animatorBridge != null)
            {
                animatorBridge.SetFlightState(ForwardSpeed, !IsDiving && ForwardSpeed >= t.vMin, IsDiving);
            }
            else if (animator != null)
            {
                animator.SetBool("IsDiving", IsDiving);
                animator.SetFloat("ForwardSpeed", ForwardSpeed);
            }
        }
    }
}

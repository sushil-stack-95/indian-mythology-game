using System.Collections.Generic;
using UnityEngine;

namespace JatayuSkyGuardian.Flight
{
    /// <summary>
    /// Safe adapter between flight gameplay and imported Jatayu Animator Controllers.
    /// Supports both legacy parameter naming conventions used by the two flight controllers.
    /// Missing parameters are ignored instead of producing Animator warnings.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class JatayuAnimatorBridge : MonoBehaviour
    {
        [SerializeField] private Animator targetAnimator;

        private readonly HashSet<int> _floatParameters = new HashSet<int>();
        private readonly HashSet<int> _boolParameters = new HashSet<int>();
        private readonly HashSet<int> _triggerParameters = new HashSet<int>();

        private static readonly int SpeedHash = Animator.StringToHash("Speed");
        private static readonly int ForwardSpeedHash = Animator.StringToHash("ForwardSpeed");
        private static readonly int IsGlidingHash = Animator.StringToHash("IsGliding");
        private static readonly int IsDivingHash = Animator.StringToHash("IsDiving");
        private static readonly int FlapTriggerHash = Animator.StringToHash("FlapTrigger");
        private static readonly int FlapHash = Animator.StringToHash("Flap");

        private void Awake()
        {
            if (targetAnimator == null)
                targetAnimator = GetComponentInChildren<Animator>();

            RefreshParameterCache();
        }

        public void SetAnimator(Animator animator)
        {
            targetAnimator = animator;
            RefreshParameterCache();
        }

        public void SetFlightState(float forwardSpeed, bool isGliding, bool isDiving)
        {
            if (targetAnimator == null) return;

            SetFloatIfAvailable(SpeedHash, forwardSpeed);
            SetFloatIfAvailable(ForwardSpeedHash, forwardSpeed);
            SetBoolIfAvailable(IsGlidingHash, isGliding);
            SetBoolIfAvailable(IsDivingHash, isDiving);
        }

        public void TriggerFlap()
        {
            if (targetAnimator == null) return;

            if (_triggerParameters.Contains(FlapTriggerHash))
                targetAnimator.SetTrigger(FlapTriggerHash);
            else if (_triggerParameters.Contains(FlapHash))
                targetAnimator.SetTrigger(FlapHash);
        }

        public void TriggerAttack() { TriggerIfAvailable(Animator.StringToHash("Attack")); }
        public void TriggerWingGust() { TriggerIfAvailable(Animator.StringToHash("WingGust")); }
        public void TriggerTakeoff() { TriggerIfAvailable(Animator.StringToHash("Takeoff")); }
        public void TriggerLanding() { TriggerIfAvailable(Animator.StringToHash("Landing")); }

        private void TriggerIfAvailable(int hash)
        {
            if (targetAnimator != null && _triggerParameters.Contains(hash)) targetAnimator.SetTrigger(hash);
        }

        private void RefreshParameterCache()
        {
            _floatParameters.Clear();
            _boolParameters.Clear();
            _triggerParameters.Clear();

            if (targetAnimator == null || targetAnimator.runtimeAnimatorController == null)
                return;

            foreach (AnimatorControllerParameter parameter in targetAnimator.parameters)
            {
                int hash = parameter.nameHash;
                switch (parameter.type)
                {
                    case AnimatorControllerParameterType.Float:
                        _floatParameters.Add(hash);
                        break;
                    case AnimatorControllerParameterType.Bool:
                        _boolParameters.Add(hash);
                        break;
                    case AnimatorControllerParameterType.Trigger:
                        _triggerParameters.Add(hash);
                        break;
                }
            }
        }

        private void SetFloatIfAvailable(int hash, float value)
        {
            if (_floatParameters.Contains(hash))
                targetAnimator.SetFloat(hash, value);
        }

        private void SetBoolIfAvailable(int hash, bool value)
        {
            if (_boolParameters.Contains(hash))
                targetAnimator.SetBool(hash, value);
        }
    }
}

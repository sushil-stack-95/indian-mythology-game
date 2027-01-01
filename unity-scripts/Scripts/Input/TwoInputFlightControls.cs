using System;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem.EnhancedTouch;
using Touch = UnityEngine.InputSystem.EnhancedTouch.Touch;

namespace JatayuSkyGuardian.Input
{
    /// <summary>
    /// Simplified 2-Input Mobile Controls:
    /// - Input 1: Left 55% Dynamic Floating Glide Pad (Pitch + Bank/Turn)
    /// - Input 2: Bottom-Right Smart Action Button (Tap = Flap/Wing Gust, Hold = Sun Dive, Release = Talon Strike)
    /// </summary>
    public class TwoInputFlightControls : MonoBehaviour
    {
        [Header("Glide Pad Tuning")]
        [SerializeField] private float maxPadRadiusPx = 110f;
        [SerializeField] private float deadzone = 0.08f;
        [SerializeField] private float responseExponent = 1.6f;
        [SerializeField] private bool invertY;

        private int _steerFingerId = -1;
        private Vector2 _steerOrigin;
        private Vector2 _steerCurrent;

        private bool _actionHeld;
        private float _actionHoldTimer;
        private bool _pendingFlap;

        public Vector2 SteerInput { get; private set; }
        public bool IsHoldingDive => _actionHeld && _actionHoldTimer >= 0.2f;

        public event Action OnSmartTap;
        public event Action<float> OnDiveHoldReleased;

        private void OnEnable()
        {
            EnhancedTouchSupport.Enable();
        }

        private void OnDisable()
        {
            EnhancedTouchSupport.Disable();
        }

        public void SetInvertY(bool invert) => invertY = invert;

        public bool ConsumeFlapTrigger()
        {
            if (!_pendingFlap) return false;
            _pendingFlap = false;
            return true;
        }

        // Hooked to Bottom-Right Smart Action UI EventTrigger (PointerDown)
        public void OnActionPointerDown()
        {
            if (!_actionHeld)
            {
                _actionHeld = true;
                _actionHoldTimer = 0f;
            }
        }

        // Hooked to Bottom-Right Smart Action UI EventTrigger (PointerUp / PointerExit)
        public void OnActionPointerUp()
        {
            if (!_actionHeld) return;
            float held = _actionHoldTimer;
            _actionHeld = false;
            _actionHoldTimer = 0f;

            if (held < 0.24f)
            {
                _pendingFlap = true;
                OnSmartTap?.Invoke();
            }
            else
            {
                OnDiveHoldReleased?.Invoke(held);
            }
        }

        private void Update()
        {
            if (_actionHeld)
            {
                _actionHoldTimer += Time.unscaledDeltaTime;
            }

            foreach (var touch in Touch.activeTouches)
            {
                if (touch.phase == UnityEngine.InputSystem.TouchPhase.Began)
                {
                    bool isLeftZone = touch.screenPosition.x <= Screen.width * 0.58f;
                    bool overUI = EventSystem.current != null && EventSystem.current.IsPointerOverGameObject(touch.touchId);
                    if (isLeftZone && !overUI && _steerFingerId == -1)
                    {
                        _steerFingerId = touch.finger.index;
                        _steerOrigin = touch.screenPosition;
                        _steerCurrent = touch.screenPosition;
                    }
                }
                else if (touch.finger.index == _steerFingerId)
                {
                    if (touch.phase == UnityEngine.InputSystem.TouchPhase.Moved ||
                        touch.phase == UnityEngine.InputSystem.TouchPhase.Stationary)
                    {
                        _steerCurrent = touch.screenPosition;
                    }
                    else
                    {
                        _steerFingerId = -1;
                    }
                }
            }

            Vector2 raw = Vector2.zero;
            if (_steerFingerId != -1)
            {
                Vector2 delta = (_steerCurrent - _steerOrigin) / maxPadRadiusPx;
                raw.x = Mathf.Clamp(delta.x, -1f, 1f);
                raw.y = Mathf.Clamp(invertY ? -delta.y : delta.y, -1f, 1f);
            }
            else
            {
                // Editor / Keyboard testing fallback
                float kx = UnityEngine.Input.GetAxisRaw("Horizontal");
                float ky = UnityEngine.Input.GetAxisRaw("Vertical");
                raw = new Vector2(kx, invertY ? -ky : ky);
            }

            SteerInput = new Vector2(ApplyCurve(raw.x), ApplyCurve(raw.y));
        }

        private float ApplyCurve(float val)
        {
            float abs = Mathf.Abs(val);
            if (abs < deadzone) return 0f;
            float norm = (abs - deadzone) / (1f - deadzone);
            return Mathf.Sign(val) * Mathf.Pow(Mathf.Min(1f, norm), responseExponent);
        }
    }
}

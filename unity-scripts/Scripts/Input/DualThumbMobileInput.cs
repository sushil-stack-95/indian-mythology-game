using System;
using UnityEngine;
using UnityEngine.EventSystems;

namespace JatayuSkyGuardian.Input
{
    /// <summary>
    /// Multi-touch EventSystem input controller for landscape mobile flight:
    /// - Left half: Floating Virtual Joystick (yaw/bank + pitch steering)
    /// - Right half: Touch-drag camera orbit rotation
    /// - Dedicated UI button hooks: Flap, Glide Boost, Wing Gust, and Sun Dive (hold)
    /// Attach to a full-screen transparent raycast Image behind the ability buttons.
    /// </summary>
    public class DualThumbMobileInput : MonoBehaviour, IPointerDownHandler, IDragHandler, IPointerUpHandler
    {
        [Header("Floating Virtual Joystick UI")]
        [SerializeField] private RectTransform touchSurfaceRect;
        [SerializeField] private RectTransform joystickBackground;
        [SerializeField] private RectTransform joystickKnob;
        [SerializeField] private float joystickRadiusPx = 110f;
        [SerializeField] private float deadzone = 0.08f;
        [SerializeField] private float responseExponent = 1.6f;
        [SerializeField] private bool invertY;

        [Header("Right-Half Camera Drag")]
        [SerializeField] private float cameraOrbitSensitivity = 0.18f;

        private int _leftPointerId = int.MinValue;
        private int _rightPointerId = int.MinValue;

        private Vector2 _joystickOriginLocal;
        private Vector2 _rawSteer;
        private Vector2 _lastRightScreenPos;
        private Vector2 _accumulatedCameraDelta;

        public Vector2 SteeringInput { get; private set; }
        public Vector2 CameraOrbitDelta { get; private set; }
        public Vector2 CameraDelta => CameraOrbitDelta;
        public bool IsCameraDragging => _rightPointerId != int.MinValue;
        public bool IsSunDiving { get; private set; }
        public bool IsDiving => IsSunDiving;

        public event Action OnFlapPressed;
        public event Action OnGlideBoostPressed;
        public event Action OnWingGustPressed;
        public event Action<bool> OnSunDiveStateChanged;

        private void Awake()
        {
            if (touchSurfaceRect == null)
            {
                touchSurfaceRect = transform as RectTransform;
            }
            SetJoystickVisualActive(false);
        }

        public void SetInvertY(bool invert) => invertY = invert;

        public void OnPointerDown(PointerEventData eventData)
        {
            bool isLeftHalf = eventData.position.x < Screen.width * 0.5f;

            if (isLeftHalf && _leftPointerId == int.MinValue)
            {
                _leftPointerId = eventData.pointerId;
                if (ScreenToLocal(eventData.position, eventData.pressEventCamera, out Vector2 localPos))
                {
                    _joystickOriginLocal = localPos;
                    if (joystickBackground != null)
                    {
                        joystickBackground.anchoredPosition = localPos;
                    }
                    if (joystickKnob != null)
                    {
                        joystickKnob.anchoredPosition = Vector2.zero;
                    }
                    SetJoystickVisualActive(true);
                }
                _rawSteer = Vector2.zero;
            }
            else if (!isLeftHalf && _rightPointerId == int.MinValue)
            {
                _rightPointerId = eventData.pointerId;
                _lastRightScreenPos = eventData.position;
            }
        }

        public void OnDrag(PointerEventData eventData)
        {
            if (eventData.pointerId == _leftPointerId)
            {
                if (ScreenToLocal(eventData.position, eventData.pressEventCamera, out Vector2 localPos))
                {
                    Vector2 delta = localPos - _joystickOriginLocal;
                    Vector2 clamped = Vector2.ClampMagnitude(delta, joystickRadiusPx);

                    if (joystickKnob != null)
                    {
                        joystickKnob.anchoredPosition = clamped;
                    }

                    Vector2 normalized = clamped / joystickRadiusPx;
                    _rawSteer = new Vector2(normalized.x, invertY ? -normalized.y : normalized.y);
                }
            }
            else if (eventData.pointerId == _rightPointerId)
            {
                Vector2 delta = eventData.position - _lastRightScreenPos;
                _lastRightScreenPos = eventData.position;
                _accumulatedCameraDelta += delta * cameraOrbitSensitivity;
            }
        }

        public void OnPointerUp(PointerEventData eventData)
        {
            if (eventData.pointerId == _leftPointerId)
            {
                _leftPointerId = int.MinValue;
                _rawSteer = Vector2.zero;
                SetJoystickVisualActive(false);
            }
            else if (eventData.pointerId == _rightPointerId)
            {
                _rightPointerId = int.MinValue;
            }
        }

        private void Update()
        {
            // Flush camera drag delta once per frame
            CameraOrbitDelta = _accumulatedCameraDelta;
            _accumulatedCameraDelta = Vector2.zero;

            // Editor / Desktop fallback when left touch joystick is idle
            Vector2 activeRaw = _rawSteer;
            if (_leftPointerId == int.MinValue)
            {
                float kx = UnityEngine.Input.GetAxisRaw("Horizontal");
                float ky = UnityEngine.Input.GetAxisRaw("Vertical");
                if (Mathf.Abs(kx) > 0.01f || Mathf.Abs(ky) > 0.01f)
                {
                    activeRaw = new Vector2(kx, invertY ? -ky : ky);
                }

                if (UnityEngine.Input.GetKeyDown(KeyCode.Space)) TriggerFlapButton();
                if (UnityEngine.Input.GetKeyDown(KeyCode.LeftShift)) TriggerGlideBoostButton();
                if (UnityEngine.Input.GetKeyDown(KeyCode.E)) TriggerWingGustButton();
                if (UnityEngine.Input.GetKeyDown(KeyCode.Q)) SetSunDiveHeld(true);
                if (UnityEngine.Input.GetKeyUp(KeyCode.Q)) SetSunDiveHeld(false);
            }

            SteeringInput = new Vector2(ApplyCurve(activeRaw.x), ApplyCurve(activeRaw.y));
        }

        // --- Dedicated Ability Button Hooks (Bind in Inspector UI Buttons / EventTriggers) ---

        public void TriggerFlapButton() => OnFlapPressed?.Invoke();

        public void TriggerGlideBoostButton() => OnGlideBoostPressed?.Invoke();

        public void TriggerWingGustButton() => OnWingGustPressed?.Invoke();

        public void SetSunDiveHeld(bool held)
        {
            if (IsSunDiving == held) return;
            IsSunDiving = held;
            OnSunDiveStateChanged?.Invoke(held);
        }

        private bool ScreenToLocal(Vector2 screenPos, UnityEngine.Camera uiCam, out Vector2 localPos)
        {
            if (touchSurfaceRect == null)
            {
                localPos = Vector2.zero;
                return false;
            }
            return RectTransformUtility.ScreenPointToLocalPointInRectangle(touchSurfaceRect, screenPos, uiCam, out localPos);
        }

        private void SetJoystickVisualActive(bool visible)
        {
            if (joystickBackground != null)
            {
                joystickBackground.gameObject.SetActive(visible);
            }
        }

        private float ApplyCurve(float value)
        {
            float abs = Mathf.Abs(value);
            if (abs < deadzone) return 0f;
            float norm = (abs - deadzone) / (1f - deadzone);
            return Mathf.Sign(value) * Mathf.Pow(Mathf.Min(1f, norm), responseExponent);
        }
    }
}

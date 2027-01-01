using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace JatayuSkyGuardian.UI
{
    /// <summary>
    /// Top-center Finish Line progress bar + remaining distance counter +
    /// Edge-of-screen Waypoint Arrow when the finish beacon leaves the camera view.
    /// </summary>
    public class DistanceHUD : MonoBehaviour
    {
        [Header("Scene References")]
        [SerializeField] private Transform player;
        [SerializeField] private Transform finishLine;
        [SerializeField] private UnityEngine.Camera mainCamera;

        [Header("Top-Center Progress Bar")]
        [SerializeField] private Slider progressSlider;
        [SerializeField] private TextMeshProUGUI distanceText;

        [Header("Edge-of-Screen Waypoint Arrow")]
        [SerializeField] private RectTransform waypointArrow;
        [SerializeField] private float screenEdgePaddingPx = 48f;

        private float _totalStartDistance;

        private void Start()
        {
            if (mainCamera == null)
            {
                mainCamera = UnityEngine.Camera.main;
            }
            RecalculateStartDistance();
        }

        public void SetTargets(Transform playerTransform, Transform finishTransform)
        {
            player = playerTransform;
            finishLine = finishTransform;
            RecalculateStartDistance();
        }

        public void RecalculateStartDistance()
        {
            if (player != null && finishLine != null)
            {
                _totalStartDistance = Mathf.Max(1f, Vector3.Distance(player.position, finishLine.position));
            }
        }

        private void Update()
        {
            if (player == null || finishLine == null || _totalStartDistance <= 0f) return;

            float remaining = Vector3.Distance(player.position, finishLine.position);
            float progress = Mathf.Clamp01(1f - (remaining / _totalStartDistance));

            if (progressSlider != null)
            {
                progressSlider.value = progress;
            }
            if (distanceText != null)
            {
                distanceText.text = $"{Mathf.CeilToInt(remaining)} m";
            }

            UpdateOffscreenWaypointArrow();
        }

        private void UpdateOffscreenWaypointArrow()
        {
            if (waypointArrow == null || mainCamera == null) return;

            Vector3 viewportPos = mainCamera.WorldToViewportPoint(finishLine.position);
            bool isBehind = viewportPos.z < 0f;
            if (isBehind)
            {
                viewportPos.x = 1f - viewportPos.x;
                viewportPos.y = 1f - viewportPos.y;
            }

            bool onScreen = !isBehind &&
                            viewportPos.x >= 0.05f && viewportPos.x <= 0.95f &&
                            viewportPos.y >= 0.05f && viewportPos.y <= 0.95f;

            waypointArrow.gameObject.SetActive(!onScreen);
            if (onScreen) return;

            Vector2 dirFromCenter = new Vector2(viewportPos.x - 0.5f, viewportPos.y - 0.5f);
            if (dirFromCenter.sqrMagnitude < 0.0001f)
            {
                dirFromCenter = Vector2.up;
            }
            dirFromCenter.Normalize();

            float halfW = (Screen.width * 0.5f) - screenEdgePaddingPx;
            float halfH = (Screen.height * 0.5f) - screenEdgePaddingPx;
            float scaleX = Mathf.Abs(dirFromCenter.x) > 0.001f ? halfW / Mathf.Abs(dirFromCenter.x) : float.MaxValue;
            float scaleY = Mathf.Abs(dirFromCenter.y) > 0.001f ? halfH / Mathf.Abs(dirFromCenter.y) : float.MaxValue;
            float t = Mathf.Min(scaleX, scaleY);

            Vector2 screenPos = new Vector2(Screen.width * 0.5f, Screen.height * 0.5f) + dirFromCenter * t;
            waypointArrow.position = screenPos;

            float angleDeg = Mathf.Atan2(dirFromCenter.y, dirFromCenter.x) * Mathf.Rad2Deg - 90f;
            waypointArrow.rotation = Quaternion.Euler(0f, 0f, angleDeg);
        }
    }
}

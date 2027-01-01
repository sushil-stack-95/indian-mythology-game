using System.Collections.Generic;
using UnityEngine;

namespace JatayuSkyGuardian.Flight
{
    /// <summary>Jatayu aerial strike and wing-gust abilities. Wire public methods to UI/input.</summary>
    public sealed class JatayuCombatController : MonoBehaviour
    {
        [SerializeField] private JatayuAnimatorBridge animatorBridge;
        [SerializeField] private Transform attackOrigin;
        [SerializeField] private float strikeRange = 5.5f;
        [SerializeField] private float strikeRadius = 1.6f;
        [SerializeField] private float strikeDamage = 25f;
        [SerializeField] private float strikeCooldown = 1.1f;
        [SerializeField] private float gustRadius = 8f;
        [SerializeField] private float gustForce = 12f;
        [SerializeField] private float gustCooldown = 4f;
        [SerializeField] private LayerMask targetLayers = ~0;
        private float strikeTimer;
        private float gustTimer;
        public bool CanStrike => strikeTimer <= 0f;
        public bool CanGust => gustTimer <= 0f;

        private void Awake()
        {
            if (animatorBridge == null) animatorBridge = GetComponentInChildren<JatayuAnimatorBridge>();
            if (attackOrigin == null) attackOrigin = transform;
        }
        private void Update()
        {
            strikeTimer = Mathf.Max(0f, strikeTimer - Time.deltaTime);
            gustTimer = Mathf.Max(0f, gustTimer - Time.deltaTime);
        }
        public bool TryWingStrike()
        {
            if (!CanStrike) return false;
            strikeTimer = strikeCooldown;
            animatorBridge?.TriggerAttack();
            Vector3 origin = attackOrigin != null ? attackOrigin.position : transform.position;
            Collider[] hits = Physics.OverlapSphere(origin + transform.forward * strikeRange, strikeRadius, targetLayers, QueryTriggerInteraction.Ignore);
            var damagedTargets = new HashSet<IDamageable>();
            foreach (Collider hit in hits)
            {
                if (hit.transform.root == transform.root) continue;
                IDamageable target = hit.GetComponentInParent<IDamageable>();
                if (target != null && damagedTargets.Add(target)) target.TakeDamage(strikeDamage);
            }
            return true;
        }
        public bool TryWingGust()
        {
            if (!CanGust) return false;
            gustTimer = gustCooldown;
            animatorBridge?.TriggerWingGust();
            Collider[] hits = Physics.OverlapSphere(transform.position + transform.forward * 2f, gustRadius, targetLayers, QueryTriggerInteraction.Ignore);
            var affectedBodies = new HashSet<Rigidbody>();
            var damagedTargets = new HashSet<IDamageable>();
            foreach (Collider hit in hits)
            {
                if (hit.transform.root == transform.root) continue;
                Rigidbody body = hit.attachedRigidbody;
                if (body != null && affectedBodies.Add(body))
                {
                    Vector3 direction = (hit.bounds.center - transform.position).normalized;
                    body.AddForce((direction + Vector3.up * 0.35f) * gustForce, ForceMode.Impulse);
                }
                IDamageable target = hit.GetComponentInParent<IDamageable>();
                if (target != null && damagedTargets.Add(target)) target.TakeDamage(strikeDamage * 0.35f);
            }
            return true;
        }
        private void OnDrawGizmosSelected()
        {
            Transform origin = attackOrigin != null ? attackOrigin : transform;
            Gizmos.color = new Color(1f, 0.55f, 0.12f, 0.8f);
            Gizmos.DrawWireSphere(origin.position + transform.forward * strikeRange, strikeRadius);
            Gizmos.color = new Color(0.25f, 0.7f, 1f, 0.6f);
            Gizmos.DrawWireSphere(transform.position + transform.forward * 2f, gustRadius);
        }
    }
    public interface IDamageable { void TakeDamage(float amount); }
}
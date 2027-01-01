using System.Collections;
using UnityEngine;
using UnityEngine.Events;
using JatayuSkyGuardian.Flight;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Timed aerial boss patterns. Animator and VFX are driven through optional UnityEvents.</summary>
    public sealed class RavanaBossAttackPattern : MonoBehaviour
    {
        [SerializeField] private Transform target;
        [SerializeField] private Transform attackOrigin;
        [SerializeField] private LayerMask targetLayers = ~0;
        [SerializeField] private float attackDamage = 18f;
        [SerializeField] private float attackRange = 14f;
        [SerializeField] private float attackRadius = 3f;
        [SerializeField] private float cooldown = 3.5f;
        [SerializeField] private float telegraphDuration = 0.8f;
        [SerializeField] private UnityEvent onTelegraph;
        [SerializeField] private UnityEvent onFire;
        [SerializeField] private UnityEvent onRecovery;

        private bool attacking;
        private float nextAttackTime;

        private void Awake()
        {
            if (attackOrigin == null) attackOrigin = transform;
            if (target == null)
            {
                GameObject player = GameObject.FindGameObjectWithTag("Player");
                if (player != null) target = player.transform;
            }
        }

        private void Update()
        {
            if (attacking || target == null || Time.time < nextAttackTime) return;
            if (Vector3.Distance(attackOrigin.position, target.position) <= attackRange)
                StartCoroutine(ExecutePattern());
        }

        private IEnumerator ExecutePattern()
        {
            attacking = true;
            nextAttackTime = Time.time + cooldown;
            onTelegraph?.Invoke();
            yield return new WaitForSeconds(telegraphDuration);

            Vector3 direction = (target != null ? target.position - attackOrigin.position : transform.forward).normalized;
            Vector3 center = attackOrigin.position + direction * (attackRange * 0.55f);
            Collider[] hits = Physics.OverlapSphere(center, attackRadius, targetLayers, QueryTriggerInteraction.Ignore);
            foreach (Collider hit in hits)
            {
                if (hit.transform.root == transform.root) continue;
                ChapterManager chapter = hit.GetComponentInParent<ChapterManager>();
                chapter?.ApplyDamage(attackDamage);
                Rigidbody body = hit.attachedRigidbody;
                if (body != null) body.AddForce(direction * 7f + Vector3.up * 2f, ForceMode.Impulse);
            }

            onFire?.Invoke();
            yield return new WaitForSeconds(0.65f);
            onRecovery?.Invoke();
            attacking = false;
        }

        public void SetTarget(Transform value) { target = value; }
        private void OnDisable() { StopAllCoroutines(); attacking = false; }

        private void OnDrawGizmosSelected()
        {
            Transform origin = attackOrigin != null ? attackOrigin : transform;
            Gizmos.color = Color.magenta;
            Gizmos.DrawWireSphere(origin.position + origin.forward * (attackRange * 0.55f), attackRadius);
        }
    }
}
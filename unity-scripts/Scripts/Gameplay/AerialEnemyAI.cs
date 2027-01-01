using UnityEngine;
using UnityEngine.Events;
using JatayuSkyGuardian.Flight;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Lightweight flying enemy with patrol, pursuit, attack and damage states.</summary>
    public sealed class AerialEnemyAI : MonoBehaviour, IDamageable
    {
        public enum State { Patrol, Pursue, Attack, Defeated }

        [Header("Target and Movement")]
        [SerializeField] private Transform target;
        [SerializeField] private Transform[] patrolPoints;
        [SerializeField] private float patrolSpeed = 5f;
        [SerializeField] private float chaseSpeed = 8f;
        [SerializeField] private float turnSpeed = 3f;
        [SerializeField] private float detectionRange = 24f;
        [SerializeField] private float attackRange = 4f;
        [SerializeField] private float stoppingDistance = 2.5f;

        [Header("Combat")]
        [SerializeField] private float maxHealth = 60f;
        [SerializeField] private float contactDamage = 8f;
        [SerializeField] private float attackCooldown = 1.8f;
        [SerializeField] private float attackRadius = 2f;
        [SerializeField] private LayerMask playerLayers = ~0;
        [SerializeField] private UnityEvent onDefeated;

        private int patrolIndex;
        private float health;
        private float attackTimer;
        private State state;
        public State CurrentState => state;
        public float Health => health;

        private void Awake()
        {
            health = Mathf.Max(1f, maxHealth);
            if (target == null)
            {
                GameObject player = GameObject.FindGameObjectWithTag("Player");
                if (player != null) target = player.transform;
            }
            state = State.Patrol;
        }

        private void Update()
        {
            if (state == State.Defeated) return;
            attackTimer = Mathf.Max(0f, attackTimer - Time.deltaTime);

            if (target != null && Vector3.Distance(transform.position, target.position) <= detectionRange)
            {
                float distance = Vector3.Distance(transform.position, target.position);
                state = distance <= attackRange ? State.Attack : State.Pursue;
                if (state == State.Attack) AttackTarget();
                else MoveTowards(target.position, chaseSpeed);
                return;
            }

            state = State.Patrol;
            Patrol();
        }

        private void Patrol()
        {
            if (patrolPoints == null || patrolPoints.Length == 0) return;
            Transform point = patrolPoints[patrolIndex];
            if (point == null) { patrolIndex = (patrolIndex + 1) % patrolPoints.Length; return; }
            MoveTowards(point.position, patrolSpeed);
            if (Vector3.Distance(transform.position, point.position) < 1.5f)
                patrolIndex = (patrolIndex + 1) % patrolPoints.Length;
        }

        private void MoveTowards(Vector3 destination, float speed)
        {
            Vector3 offset = destination - transform.position;
            if (offset.sqrMagnitude < 0.01f) return;
            Quaternion desired = Quaternion.LookRotation(offset.normalized, Vector3.up);
            transform.rotation = Quaternion.Slerp(transform.rotation, desired, turnSpeed * Time.deltaTime);
            transform.position = Vector3.MoveTowards(transform.position, destination, speed * Time.deltaTime);
        }

        private void AttackTarget()
        {
            if (target == null || attackTimer > 0f) return;
            attackTimer = attackCooldown;
            Collider[] hits = Physics.OverlapSphere(transform.position + transform.forward * 1.2f,
                attackRadius, playerLayers, QueryTriggerInteraction.Ignore);
            foreach (Collider hit in hits)
            {
                if (hit.transform.root == transform.root) continue;
                ChapterManager chapter = hit.GetComponentInParent<ChapterManager>();
                chapter?.ApplyDamage(contactDamage);
            }
        }

        public void TakeDamage(float amount)
        {
            if (state == State.Defeated || amount <= 0f) return;
            health = Mathf.Max(0f, health - amount);
            if (health <= 0f)
            {
                state = State.Defeated;
                onDefeated?.Invoke();
                gameObject.SetActive(false);
            }
        }

        public void SetTarget(Transform newTarget) { target = newTarget; }

        private void OnDrawGizmosSelected()
        {
            Gizmos.color = Color.yellow;
            Gizmos.DrawWireSphere(transform.position, detectionRange);
            Gizmos.color = Color.red;
            Gizmos.DrawWireSphere(transform.position, attackRange);
        }
    }
}
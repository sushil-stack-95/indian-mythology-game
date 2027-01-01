using System;
using System.Collections.Generic;
using UnityEngine;
using JatayuSkyGuardian.Flight;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>Configurable two-phase Ravana boss. Attach to the boss root and wire attack points in the Inspector.</summary>
    public sealed class RavanaBossController : MonoBehaviour, IDamageable
    {
        [Header("Health and phases")]
        [SerializeField, Min(1f)] private float maxHealth = 1200f;
        [SerializeField, Range(0.1f, 0.9f)] private float phaseTwoThreshold = 0.5f;
        [SerializeField, Min(0f)] private float phaseTwoDamageMultiplier = 1.35f;
        [Header("Attack")]
        [SerializeField] private Transform attackOrigin;
        [SerializeField] private float attackRadius = 7f;
        [SerializeField] private float attackDamage = 18f;
        [SerializeField] private float attackCooldown = 3f;
        [SerializeField] private LayerMask playerLayers = ~0;
        [Header("Optional presentation")]
        [SerializeField] private Animator animator;
        [SerializeField] private string attackTrigger = "Attack";
        [SerializeField] private string phaseTwoTrigger = "PhaseTwo";
        [SerializeField] private string defeatTrigger = "Defeat";

        private float health;
        private float cooldown;
        private bool phaseTwo;
        private bool defeated;
        public float Health => health;
        public float MaxHealth => maxHealth;
        public float Health01 => maxHealth <= 0f ? 0f : health / maxHealth;
        public bool IsPhaseTwo => phaseTwo;
        public bool IsDefeated => defeated;
        public event Action<float, float> HealthChanged;
        public event Action<int> PhaseChanged;
        public event Action Defeated;

        private void Awake()
        {
            maxHealth = Mathf.Max(1f, maxHealth);
            health = maxHealth;
            attackRadius = Mathf.Max(0f, attackRadius);
            attackDamage = Mathf.Max(0f, attackDamage);
            // Give the player a readable opening before the first area attack.
            cooldown = Mathf.Max(0.25f, attackCooldown);
            if (attackOrigin == null) attackOrigin = transform;
        }

        private void Update()
        {
            if (defeated) return;
            cooldown = Mathf.Max(0f, cooldown - Time.deltaTime);
            if (cooldown <= 0f) PerformAreaAttack();
        }

        public void TakeDamage(float amount)
        {
            if (defeated || amount <= 0f) return;
            health = Mathf.Clamp(health - amount, 0f, maxHealth);
            HealthChanged?.Invoke(health, maxHealth);
            if (!phaseTwo && health <= maxHealth * phaseTwoThreshold)
            {
                phaseTwo = true;
                PhaseChanged?.Invoke(2);
                Trigger(phaseTwoTrigger);
            }
            if (health <= 0f) FinishBoss();
        }

        private void PerformAreaAttack()
        {
            cooldown = Mathf.Max(0.25f, attackCooldown * (phaseTwo ? 0.72f : 1f));
            Trigger(attackTrigger);
            Collider[] hits = Physics.OverlapSphere(attackOrigin.position, attackRadius, playerLayers, QueryTriggerInteraction.Ignore);
            var damagedReceivers = new HashSet<RavanaDamageReceiver>();
            foreach (Collider hit in hits)
            {
                if (hit.transform.root == transform.root) continue;
                // A player may have several colliders; apply one hit per receiver per attack.
                RavanaDamageReceiver receiver = hit.GetComponentInParent<RavanaDamageReceiver>();
                if (receiver != null && damagedReceivers.Add(receiver))
                    receiver.ReceiveBossDamage(attackDamage * (phaseTwo ? phaseTwoDamageMultiplier : 1f));
            }
        }

        private void FinishBoss()
        {
            if (defeated) return;
            defeated = true;
            Trigger(defeatTrigger);
            Defeated?.Invoke();
        }

        private void Trigger(string parameter)
        {
            if (animator == null || animator.runtimeAnimatorController == null || string.IsNullOrWhiteSpace(parameter)) return;
            foreach (AnimatorControllerParameter p in animator.parameters)
                if (p.type == AnimatorControllerParameterType.Trigger && p.name == parameter)
                { animator.SetTrigger(parameter); return; }
        }

        private void OnDrawGizmosSelected()
        {
            Transform origin = attackOrigin != null ? attackOrigin : transform;
            Gizmos.color = new Color(0.8f, 0.1f, 0.15f, 0.35f);
            Gizmos.DrawWireSphere(origin.position, attackRadius);
        }
    }

    /// <summary>Small adapter for player health scripts. Implement this on a player-side component.</summary>
    public abstract class RavanaDamageReceiver : MonoBehaviour
    {
        public abstract void ReceiveBossDamage(float amount);
    }
}
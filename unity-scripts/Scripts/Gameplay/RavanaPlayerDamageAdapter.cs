using UnityEngine;

namespace JatayuSkyGuardian.Gameplay
{
    /// <summary>
    /// Bridges RavanaBossController's area damage to the existing ChapterManager health/failure flow.
    /// Attach to the player root (or a parent of the player's colliders) and assign ChapterManager.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class RavanaPlayerDamageAdapter : RavanaDamageReceiver
    {
        [SerializeField] private ChapterManager chapterManager;
        [SerializeField, Min(0f)] private float incomingDamageMultiplier = 1f;

        public override void ReceiveBossDamage(float amount)
        {
            if (chapterManager == null || amount <= 0f) return;
            chapterManager.ApplyDamage(amount * Mathf.Max(0f, incomingDamageMultiplier));
        }
    }
}

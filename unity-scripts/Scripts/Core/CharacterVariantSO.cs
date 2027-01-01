using UnityEngine;

namespace JatayuSkyGuardian.Core
{
    public enum HeroAgeStage
    {
        Young,
        Youth,
        Adult,
        Elder,
        CustomHero
    }

    public enum AbilityType
    {
        SkyDash,
        SunDive,
        WingGust,
        TalonStrike
    }

    [CreateAssetMenu(fileName = "FlightTuning", menuName = "Jatayu/Flight Tuning")]
    public class FlightTuningSO : ScriptableObject
    {
        [Header("Speed Envelope (m/s)")]
        public float vMin = 8.5f;
        public float vCruise = 24.0f;
        public float vMax = 46.0f;

        [Header("Aerodynamics & Gravity")]
        public float gravityEffective = -6.8f;
        public float diveAcceleration = 30.0f;
        public float climbBleedFactor = 1.2f;
        public float baseDrag = 0.013f;
        public float inducedDragMultiplier = 0.0075f;
        public float velocityAlignRate = 7.0f;

        [Header("Turning & Auto-Level")]
        public float pitchSpeed = 80.0f;
        public float maxBankAngleDeg = 55.0f;
        public float yawFromBankDegPerSec = 56.0f;
        public float autoLevelSpeed = 5.0f;

        [Header("Flap / Wing Dash")]
        public float flapImpulse = 10.5f;
        public int maxFlapCharges = 4;
        public float flapRechargeSec = 2.0f;

        [Header("Dynamic Camera FOV")]
        public float baseFOV = 62f;
        public float boostFOV = 82f;
    }

    [CreateAssetMenu(fileName = "CharacterVariant", menuName = "Jatayu/Character Variant")]
    public class CharacterVariantSO : ScriptableObject
    {
        [Header("Identity")]
        public string characterId = "jatayu_elder";
        public string displayNameEn = "Elder Jatayu";
        public string displayNameHi = "महावीर जटायु";
        public HeroAgeStage ageStage = HeroAgeStage.Elder;

        [Header("Single-Rig Visual Variant")]
        public float modelScale = 1.05f;
        public Material featherMaterial;
        public bool enableBronzeArmor;
        public bool enableBattleScars;
        public Color wingTrailColor = new Color(1f, 0.48f, 0.16f, 1f);

        [Header("Modular References")]
        public FlightTuningSO flightTuning;
        public AnimatorOverrideController animatorOverride;
        public AbilityType[] unlockedAbilities = new[]
        {
            AbilityType.SkyDash,
            AbilityType.SunDive,
            AbilityType.WingGust,
            AbilityType.TalonStrike
        };
    }
}

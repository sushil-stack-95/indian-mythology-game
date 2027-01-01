import { CharacterConfig } from '../types/game';

/**
 * Modular Character Registry.
 * Add new mythological heroes (Garuda, Sampati, Hanuman, Arjuna, Abhimanyu) by registering
 * another CharacterConfig entry without changing flight physics or chapter engine logic.
 */
export const CHARACTER_REGISTRY: Record<string, CharacterConfig> = {
  jatayu_young: {
    id: 'jatayu_young',
    heroFamily: 'jatayu',
    displayName: { en: 'Young Jatayu', hi: 'बाल जटायु' },
    title: { en: 'Son of Aruna (Fledgling)', hi: 'अरुण-पुत्र (बाल्यावस्था)' },
    ageStage: 'young',
    unlockedByDefault: true,
    meshBuilderId: 'avian_rig',
    abilities: ['sky_dash', 'sun_dive'],
    visuals: {
      scale: 1.45,
      primaryFeatherHex: 0x9b6432,
      secondaryFeatherHex: 0xc98a4b,
      tipFeatherHex: 0xf4d29c,
      beakHex: 0xe6a137,
      eyeHex: 0xffd15c,
      trailHex: 0xffe4a8,
      hasBronzeArmor: false,
      hasRoyalRegalia: true,
      hasBattleScars: false,
      hasSolarAura: false
    },
    tuning: {
      vMin: 7.5,
      vCruise: 18.0,
      vMax: 34.0,
      gravityEffective: -5.8,
      diveAcceleration: 22.0,
      climbBleedFactor: 1.15,
      pitchSpeed: 65,
      maxBankAngleDeg: 45,
      yawFromBankDegPerSec: 46,
      autoLevelSpeed: 4.5,
      flapImpulse: 9.5,
      maxFlapCharges: 4,
      flapRechargeSec: 2.0,
      velocityAlignRate: 6.0,
      baseDrag: 0.015,
      inducedDragMultiplier: 0.008
    }
  },

  jatayu_youth: {
    id: 'jatayu_youth',
    heroFamily: 'jatayu',
    displayName: { en: 'Youth Jatayu', hi: 'युवा जटायु' },
    title: { en: 'Challenger of Surya', hi: 'सूर्य-पथ यात्री' },
    ageStage: 'youth',
    unlockedByDefault: true,
    meshBuilderId: 'avian_rig',
    abilities: ['sky_dash', 'sun_dive'],
    visuals: {
      scale: 0.88,
      primaryFeatherHex: 0x7a4722,
      secondaryFeatherHex: 0xb66a32,
      tipFeatherHex: 0xffbe6b,
      beakHex: 0xe2972e,
      eyeHex: 0xffb833,
      trailHex: 0xff9b3d,
      hasBronzeArmor: false,
      hasRoyalRegalia: true,
      hasBattleScars: false,
      hasSolarAura: true
    },
    tuning: {
      vMin: 9.0,
      vCruise: 22.0,
      vMax: 42.0,
      gravityEffective: -6.4,
      diveAcceleration: 28.0,
      climbBleedFactor: 1.35,
      pitchSpeed: 75,
      maxBankAngleDeg: 50,
      yawFromBankDegPerSec: 52,
      autoLevelSpeed: 4.8,
      flapImpulse: 11.0,
      maxFlapCharges: 4,
      flapRechargeSec: 2.1,
      velocityAlignRate: 6.5,
      baseDrag: 0.014,
      inducedDragMultiplier: 0.008
    }
  },

  jatayu_adult: {
    id: 'jatayu_adult',
    heroFamily: 'jatayu',
    displayName: { en: 'Warrior Jatayu', hi: 'योद्धा जटायु' },
    title: { en: 'Guardian of Panchavati', hi: 'पंचवटी का रक्षक' },
    ageStage: 'adult',
    unlockedByDefault: true,
    meshBuilderId: 'avian_rig',
    abilities: ['sky_dash', 'sun_dive', 'wing_gust', 'talon_strike'],
    visuals: {
      scale: 1.0,
      primaryFeatherHex: 0x56351c,
      secondaryFeatherHex: 0x8f562b,
      tipFeatherHex: 0xd9a66c,
      beakHex: 0xd9922b,
      eyeHex: 0xffa600,
      trailHex: 0xffcb66,
      hasBronzeArmor: true,
      hasRoyalRegalia: true,
      hasBattleScars: false,
      hasSolarAura: false
    },
    tuning: {
      vMin: 8.5,
      vCruise: 24.0,
      vMax: 46.0,
      gravityEffective: -6.8,
      diveAcceleration: 30.0,
      climbBleedFactor: 1.2,
      pitchSpeed: 80,
      maxBankAngleDeg: 55,
      yawFromBankDegPerSec: 56,
      autoLevelSpeed: 5.0,
      flapImpulse: 10.5,
      maxFlapCharges: 4,
      flapRechargeSec: 2.0,
      velocityAlignRate: 7.0,
      baseDrag: 0.013,
      inducedDragMultiplier: 0.0075
    }
  },

  jatayu_elder: {
    id: 'jatayu_elder',
    heroFamily: 'jatayu',
    displayName: { en: 'Elder Jatayu', hi: 'महावीर जटायु' },
    title: { en: 'The Sky Guardian', hi: 'आकाश रक्षक' },
    ageStage: 'elder',
    unlockedByDefault: true,
    meshBuilderId: 'avian_rig',
    abilities: ['sky_dash', 'sun_dive', 'wing_gust', 'talon_strike'],
    visuals: {
      scale: 1.05,
      primaryFeatherHex: 0x452b1b,
      secondaryFeatherHex: 0x73462a,
      tipFeatherHex: 0xede6dc, // Iconic white-tipped weathered feathers from chat concept
      beakHex: 0xc9882c,
      eyeHex: 0xff9f1a,
      trailHex: 0xff7b29,
      hasBronzeArmor: true,
      hasRoyalRegalia: true,
      hasBattleScars: true,
      hasSolarAura: true
    },
    tuning: {
      vMin: 8.5,
      vCruise: 24.0,
      vMax: 48.0,
      gravityEffective: -6.8,
      diveAcceleration: 31.0,
      climbBleedFactor: 1.15,
      pitchSpeed: 82,
      maxBankAngleDeg: 55,
      yawFromBankDegPerSec: 58,
      autoLevelSpeed: 5.2,
      flapImpulse: 11.2,
      maxFlapCharges: 5,
      flapRechargeSec: 1.9,
      velocityAlignRate: 7.2,
      baseDrag: 0.0125,
      inducedDragMultiplier: 0.007
    }
  },

  // --- Extensible Future Mythology Hero Slots ---
  sampati_restored: {
    id: 'sampati_restored',
    heroFamily: 'sampati',
    displayName: { en: 'Sampati (Divine Vision)', hi: 'सम्पाती (दिव्य दृष्टि)' },
    title: { en: 'Elder Brother of Jatayu', hi: 'जटायु के अग्रज — विंध्य रक्षक' },
    ageStage: 'custom_hero',
    unlockedByDefault: false,
    comingSoon: true,
    meshBuilderId: 'avian_rig',
    abilities: ['sky_dash', 'sun_dive', 'wing_gust'],
    visuals: {
      scale: 1.1,
      primaryFeatherHex: 0x5c361a,
      secondaryFeatherHex: 0xb8762c,
      tipFeatherHex: 0xffd27d,
      beakHex: 0xe69f30,
      eyeHex: 0xfff078,
      trailHex: 0xffaa33,
      hasBronzeArmor: true,
      hasRoyalRegalia: true,
      hasBattleScars: true,
      hasSolarAura: true
    },
    tuning: {
      vMin: 9.0,
      vCruise: 25.0,
      vMax: 50.0,
      gravityEffective: -6.5,
      diveAcceleration: 32.0,
      climbBleedFactor: 1.1,
      pitchSpeed: 76,
      maxBankAngleDeg: 52,
      yawFromBankDegPerSec: 54,
      autoLevelSpeed: 5.0,
      flapImpulse: 11.5,
      maxFlapCharges: 5,
      flapRechargeSec: 1.8,
      velocityAlignRate: 7.0,
      baseDrag: 0.012,
      inducedDragMultiplier: 0.007
    }
  },

  hanuman_vayuputra: {
    id: 'hanuman_vayuputra',
    heroFamily: 'hanuman',
    displayName: { en: 'Hanuman (Vayuputra)', hi: 'हनुमान जी (वायुपुत्र)' },
    title: { en: 'Coming Next: Sundara Kanda Leap', hi: 'आगामी पात्र: सुंदरकांड महावेग' },
    ageStage: 'custom_hero',
    unlockedByDefault: false,
    comingSoon: true,
    meshBuilderId: 'upcoming_placeholder',
    abilities: ['sky_dash', 'sun_dive', 'wing_gust', 'talon_strike'],
    visuals: {
      scale: 1.0,
      primaryFeatherHex: 0xd97426,
      secondaryFeatherHex: 0xf4b942,
      tipFeatherHex: 0xfff1c2,
      beakHex: 0xf4b942,
      eyeHex: 0xffcc33,
      trailHex: 0xff952b,
      hasBronzeArmor: true,
      hasRoyalRegalia: true,
      hasBattleScars: false,
      hasSolarAura: true
    },
    tuning: {
      vMin: 9.0,
      vCruise: 26.0,
      vMax: 52.0,
      gravityEffective: -6.0,
      diveAcceleration: 32.0,
      climbBleedFactor: 1.0,
      pitchSpeed: 85,
      maxBankAngleDeg: 58,
      yawFromBankDegPerSec: 60,
      autoLevelSpeed: 5.5,
      flapImpulse: 12.5,
      maxFlapCharges: 5,
      flapRechargeSec: 1.6,
      velocityAlignRate: 7.5,
      baseDrag: 0.012,
      inducedDragMultiplier: 0.0065
    }
  },

  garuda_celestial: {
    id: 'garuda_celestial',
    heroFamily: 'garuda',
    displayName: { en: 'Garuda (Vainateya)', hi: 'गरुड़ (वैनतेय)' },
    title: { en: 'Coming Next: Celestial Mount', hi: 'आगामी पात्र: श्रीहरि वाहन' },
    ageStage: 'custom_hero',
    unlockedByDefault: false,
    comingSoon: true,
    meshBuilderId: 'avian_rig',
    abilities: ['sky_dash', 'sun_dive', 'wing_gust', 'talon_strike'],
    visuals: {
      scale: 1.12,
      primaryFeatherHex: 0x8f241e,
      secondaryFeatherHex: 0xe3a832,
      tipFeatherHex: 0xfff4c2,
      beakHex: 0xf5be42,
      eyeHex: 0xffe066,
      trailHex: 0xffd24c,
      hasBronzeArmor: true,
      hasRoyalRegalia: true,
      hasBattleScars: false,
      hasSolarAura: true
    },
    tuning: {
      vMin: 9.5,
      vCruise: 27.0,
      vMax: 54.0,
      gravityEffective: -6.2,
      diveAcceleration: 34.0,
      climbBleedFactor: 1.05,
      pitchSpeed: 84,
      maxBankAngleDeg: 58,
      yawFromBankDegPerSec: 60,
      autoLevelSpeed: 5.5,
      flapImpulse: 12.0,
      maxFlapCharges: 5,
      flapRechargeSec: 1.7,
      velocityAlignRate: 7.5,
      baseDrag: 0.0115,
      inducedDragMultiplier: 0.0065
    }
  }
};

export function getCharacter(id: string): CharacterConfig {
  return CHARACTER_REGISTRY[id] ?? CHARACTER_REGISTRY.jatayu_elder;
}

export function listAllCharacters(): CharacterConfig[] {
  return Object.values(CHARACTER_REGISTRY);
}

/** Runtime helper to plug in new heroes dynamically without modifying core systems. */
export function registerCharacter(config: CharacterConfig): void {
  CHARACTER_REGISTRY[config.id] = config;
}

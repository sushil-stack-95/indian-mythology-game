import { SaveData } from './types/game';

export function createDefaultSave(): SaveData {
  return {
    unlockedChapterIndex: 1,
    featherShards: 0,
    collectedScrollIds: [],
    selectedHeroId: 'jatayu_elder',
    endlessBestScore: 0,
    language: 'en',
    invertY: false,
    lastDailyClaimIso: null,
    adFreeInterstitials: false
  };
}

/** Parse and normalize persisted data so old or corrupted saves cannot break gameplay. */
export function normalizeSave(raw: string | null): SaveData {
  if (!raw) return createDefaultSave();

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return createDefaultSave();
    }

    const data = parsed as Partial<SaveData>;
    const defaults = createDefaultSave();
    const chapter = Number(data.unlockedChapterIndex);
    const shards = Number(data.featherShards);
    const bestScore = Number(data.endlessBestScore);

    return {
      unlockedChapterIndex: Number.isFinite(chapter)
        ? Math.min(5, Math.max(1, Math.floor(chapter)))
        : defaults.unlockedChapterIndex,
      featherShards: Number.isFinite(shards) ? Math.max(0, Math.floor(shards)) : 0,
      collectedScrollIds: Array.isArray(data.collectedScrollIds)
        ? [...new Set(data.collectedScrollIds.filter((id): id is string => typeof id === 'string'))]
        : [],
      selectedHeroId: typeof data.selectedHeroId === 'string' && data.selectedHeroId.length > 0
        ? data.selectedHeroId
        : defaults.selectedHeroId,
      endlessBestScore: Number.isFinite(bestScore) ? Math.max(0, Math.floor(bestScore)) : 0,
      language: data.language === 'hi' ? 'hi' : 'en',
      invertY: data.invertY === true,
      lastDailyClaimIso: typeof data.lastDailyClaimIso === 'string' ? data.lastDailyClaimIso : null,
      adFreeInterstitials: data.adFreeInterstitials === true
    };
  } catch {
    return createDefaultSave();
  }
}

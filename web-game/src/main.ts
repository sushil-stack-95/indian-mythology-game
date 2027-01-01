import './style.css';
import { CHAPTERS, getChapterByIndex } from './data/chapters';
import { getCharacter, listAllCharacters } from './data/characters';
import { AdMobManager } from './engine/AdMobManager';
import { AssetLoader } from './engine/AssetLoader';
import { AudioSynth } from './engine/AudioSynth';
import { TwoInputControls } from './engine/Controls';
import { HudSnapshot, WorldRenderer } from './engine/WorldRenderer';
import { JatayuAnimState } from './engine/JatayuAnimations';
import { AdFormat, AdPlacementId, CameraPreset, ChapterConfig, LanguageCode, SaveData } from './types/game';
import { createDefaultSave, normalizeSave } from './save';

const SAVE_KEY = 'jatayu_sky_guardian_save_v1';

const loadSave = (): SaveData => {
  try {
    return normalizeSave(localStorage.getItem(SAVE_KEY));
  } catch {
    return createDefaultSave();
  }
};

function persistSave(save: SaveData): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Keep the current session playable if browser storage is disabled or full.
  }
}

type ScreenMode = 'menu' | 'heroes' | 'codex' | 'briefing' | 'playing' | 'paused' | 'victory' | 'defeat';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiLayer = document.getElementById('ui-layer') as HTMLDivElement;

const save = loadSave();
const audio = new AudioSynth();
const controls = new TwoInputControls(canvas);
controls.setInvertY(save.invertY);

let screen: ScreenMode = 'menu';
let currentChapter: ChapterConfig = CHAPTERS[0];
let lastVictoryShards = 0;
let doubledThisVictory = false;
let lastFailReason: 'hp' | 'heat' | 'crash' = 'hp';
let lastFailScore = 0;
let preBlessingArmed = false;

// AdMob Simulated Ad Modal for Web Preview
const showSimulatedAdModal = (
  format: AdFormat,
  placement: AdPlacementId,
  lang: LanguageCode
): Promise<boolean> => {
  return new Promise((resolve) => {
    const modal = document.createElement('div');
    modal.className = 'screen-overlay';
    modal.style.zIndex = '999';
    let remaining = format === 'rewarded' ? 3 : 2;

    const renderModal = () => {
      const label =
        format === 'rewarded'
          ? lang === 'hi'
            ? `AdMob पुरस्कृत विज्ञापन (${placement})`
            : `AdMob Rewarded Ad (${placement})`
          : lang === 'hi'
            ? `AdMob ट्रांज़िशन विज्ञापन (${placement})`
            : `AdMob Interstitial (${placement})`;

      modal.innerHTML = `
        <div class="card" style="max-width:420px; text-align:center;">
          <span class="pill">TEST AD UNIT • ${format.toUpperCase()}</span>
          <h2 style="margin-top:10px;">${label}</h2>
          <p>${
            remaining > 0
              ? `Completing in ${remaining}s...`
              : format === 'rewarded'
                ? 'Reward unlocked! Tap Claim to continue.'
                : 'Ready to continue.'
          }</p>
          <div class="row" style="justify-content:center; margin-top:14px;">
            <button id="ad-claim-btn" class="btn btn-primary" ${remaining > 0 ? 'disabled' : ''}>
              ${remaining > 0 ? `Please wait (${remaining}s)` : 'Continue / Claim'}
            </button>
            ${
              format === 'rewarded'
                ? `<button id="ad-skip-btn" class="btn btn-sm">Cancel (No Reward)</button>`
                : ''
            }
          </div>
        </div>
      `;

      const claimBtn = modal.querySelector('#ad-claim-btn') as HTMLButtonElement | null;
      claimBtn?.addEventListener('click', () => {
        window.clearInterval(timer);
        modal.remove();
        resolve(true);
      });
      const skipBtn = modal.querySelector('#ad-skip-btn') as HTMLButtonElement | null;
      skipBtn?.addEventListener('click', () => {
        window.clearInterval(timer);
        modal.remove();
        resolve(false);
      });
    };

    renderModal();
    document.body.appendChild(modal);

    const timer = window.setInterval(() => {
      remaining--;
      if (remaining <= 0) {
        window.clearInterval(timer);
      }
      renderModal();
    }, 1000);
  });
};

const adMob = new AdMobManager(showSimulatedAdModal);
adMob.setAdFreeInterstitials(save.adFreeInterstitials);

const world = new WorldRenderer(canvas, controls, audio, {
  onChapterCompleted: (shardsEarned, newScrolls) => {
    adMob.resetFailures();
    lastVictoryShards = shardsEarned;
    doubledThisVictory = false;
    save.featherShards += shardsEarned;
    for (const id of newScrolls) {
      if (!save.collectedScrollIds.includes(id)) {
        save.collectedScrollIds.push(id);
      }
    }
    if (!currentChapter.isEndless && currentChapter.index >= save.unlockedChapterIndex && currentChapter.index < 5) {
      save.unlockedChapterIndex = currentChapter.index + 1;
    }
    persistSave(save);
    screen = 'victory';
    renderUI();
  },
  onChapterFailed: (reason, score) => {
    adMob.registerFailure();
    lastFailReason = reason;
    lastFailScore = score;
    if (score > save.endlessBestScore) {
      save.endlessBestScore = score;
      persistSave(save);
    }
    screen = 'defeat';
    renderUI();
  }
});

// Preload real GLB models, HDRI skyboxes & photogrammetry PBR maps, then start menu preview
interface PauranicDebugHandle {
  showView: (opts: {
    chapterIndex?: number;
    characterId?: string;
    anim?: JatayuAnimState | null;
    cameraPreset?: CameraPreset | null;
    hideUi?: boolean;
    showHud?: boolean;
    dialogue?: { speaker: string; line: string } | null;
    paused?: boolean;
  }) => Promise<ReturnType<WorldRenderer['getDebugMetrics']>>;
  getMetrics: () => ReturnType<WorldRenderer['getDebugMetrics']>;
}

const pauranicDebug: PauranicDebugHandle = {
  showView: async (opts) => {
    await AssetLoader.preloadAll();
    const ch = getChapterByIndex(opts.chapterIndex ?? 1);
    const char = getCharacter(opts.characterId ?? 'jatayu_adult');
    currentChapter = ch;
    world.startChapter(ch, char, save.collectedScrollIds, save.language);
    if (opts.showHud) {
      screen = 'playing';
      renderUI();
    } else if (opts.hideUi) {
      uiLayer.innerHTML = '';
    }
    world.setDebugState({
      anim: opts.anim ?? null,
      cameraPreset: opts.cameraPreset ?? null,
      dialogue: opts.dialogue ?? null,
      snapCamera: true
    });
    if (opts.paused !== undefined) {
      world.setPaused(opts.paused);
    }
    world.update(0.016);
    world.update(0.016);
    return world.getDebugMetrics();
  },
  getMetrics: () => world.getDebugMetrics()
};

(window as unknown as { __pauranicDebug?: PauranicDebugHandle }).__pauranicDebug = pauranicDebug;

const showcaseMode = new URLSearchParams(window.location.search).get('showcase');

void AssetLoader.preloadAll().then(() => {
  if (showcaseMode) {
    const map: Record<
      string,
      {
        chapterIndex?: number;
        characterId?: string;
        anim: JatayuAnimState;
        cameraPreset: CameraPreset;
        showHud?: boolean;
        dialogue?: { speaker: string; line: string } | null;
      }
    > = {
      idle: { chapterIndex: 1, characterId: 'jatayu_adult', anim: 'idle', cameraPreset: 'chase' },
      closeup: { chapterIndex: 1, characterId: 'jatayu_adult', anim: 'idle', cameraPreset: 'closeup' },
      flight: { chapterIndex: 1, characterId: 'jatayu_young', anim: 'flying', cameraPreset: 'chase', showHud: true },
      flap: { chapterIndex: 1, characterId: 'jatayu_adult', anim: 'flap', cameraPreset: 'chase' },
      glide: { chapterIndex: 1, characterId: 'jatayu_adult', anim: 'glide', cameraPreset: 'chase' },
      dive: { chapterIndex: 2, characterId: 'jatayu_adult', anim: 'dive', cameraPreset: 'dive_wing' },
      sampati: {
        chapterIndex: 1,
        characterId: 'jatayu_young',
        anim: 'flying',
        cameraPreset: 'side_story',
        showHud: true,
        dialogue: { speaker: 'Sampati', line: 'Chhote! Hawa se ladna nahi, uske saath behna seekh!' }
      }
    };
    const cfg = map[showcaseMode] ?? map.idle;
    void pauranicDebug.showView({
      ...cfg,
      hideUi: !cfg.showHud,
      paused: true
    }).then((metrics) => {
      const badge = document.createElement('div');
      badge.id = 'showcase-metrics';
      badge.style.cssText =
        'position:fixed;bottom:38px;left:12px;z-index:999;padding:4px 8px;border-radius:6px;background:rgba(14,10,6,0.75);color:#ffe4a3;font:12px/1.4 monospace;pointer-events:none;';
      badge.textContent = `VIEW:${showcaseMode} | anim:${metrics.animState} | cam:${metrics.cameraPreset} | bones:${metrics.boneCount} | regalia:${metrics.regaliaCount} | draws:${metrics.drawCallMeshCount} | vpH:${Math.round(metrics.viewportHeightFraction * 100)}% | sampati:${metrics.hasSampati}`;
      document.body.appendChild(badge);
    });
    return;
  }
  world.startChapter(CHAPTERS[0], getCharacter('jatayu_adult'), save.collectedScrollIds, save.language);
  world.setDebugState({ anim: 'idle', cameraPreset: 'chase', snapCamera: true });
  world.setPaused(true);
});

async function launchChapter(chapter: ChapterConfig): Promise<void> {
  audio.unlock();
  await AssetLoader.preloadAll();
  currentChapter = chapter;
  const charId = chapter.isEndless ? save.selectedHeroId : chapter.characterId;
  const char = getCharacter(charId);
  adMob.resetAttemptState();
  world.startChapter(chapter, char, save.collectedScrollIds, save.language);
  if (preBlessingArmed) {
    world.applyPreBlessing();
    preBlessingArmed = false;
  }
  screen = 'playing';
  renderUI();
}

function canClaimDaily(): boolean {
  if (!save.lastDailyClaimIso) return true;
  const last = new Date(save.lastDailyClaimIso).getTime();
  return Date.now() - last >= 24 * 60 * 60 * 1000;
}

function renderUI(): void {
  const lang = save.language;

  if (screen === 'menu') {
    const dailyReady = canClaimDaily();
    uiLayer.innerHTML = `
      <div class="screen-overlay">
        <div class="card">
          <div class="between">
            <div>
              <span class="pill">PAURANICVERSE • BOOK 1: JATAYU</span>
              <h1 style="margin-top:6px;">${lang === 'hi' ? 'पौराणिकवर्स — जटायु: आकाश रक्षक' : 'PauranicVerse — Jatayu: The Sky Guardian'}</h1>
            </div>
            <div class="row">
              <span class="pill">🪶 ${save.featherShards}</span>
              <span class="pill">📜 ${save.collectedScrollIds.length}/15</span>
              <button id="lang-btn" class="btn btn-sm">${lang === 'en' ? 'हिंदी / EN' : 'EN / हिंदी'}</button>
            </div>
          </div>

          <p>${
            lang === 'hi'
              ? 'बाल्यावस्था की पहली उड़ान से सूर्य यात्रा, पंचवटी रक्षा, रावण युद्ध और श्रीराम के हाथों मोक्ष तक।'
              : 'Soar from childhood training with Sampati to Surya Yatra, Panchavati defense, the duel with Ravana, and Moksha.'
          }</p>

          <div class="row" style="margin-bottom:10px;">
            <button id="heroes-btn" class="btn">🦅 ${lang === 'hi' ? 'पात्र / हीरो रोस्टर' : 'Heroes & Jatayu Forms'}</button>
            <button id="codex-btn" class="btn">📜 ${lang === 'hi' ? 'कथा संग्रह' : 'Katha Codex'}</button>
            ${
              dailyReady
                ? `<button id="daily-btn" class="btn btn-ad">🎁 ${
                    lang === 'hi' ? 'दैनिक भेंट (+40 / 2x Ad)' : 'Daily Blessing (+40 / 2x Ad)'
                  }</button>`
                : ''
            }
          </div>

          <div class="grid">
            ${CHAPTERS.map((ch) => {
              const unlocked = ch.isEndless === true || ch.index <= save.unlockedChapterIndex;
              return `
                <div class="tile ${unlocked ? '' : 'locked'}">
                  <div class="between">
                    <strong>${ch.title[lang]}</strong>
                    ${ch.noInterstitialZone ? '<span class="pill">Ad-Free Finale</span>' : ''}
                  </div>
                  <div style="font-size:12px; color:#d8c6aa; margin:4px 0 10px;">${ch.subtitle[lang]}</div>
                  <button class="btn btn-sm ${unlocked ? 'btn-primary' : ''}" data-ch-id="${ch.id}" ${
                    unlocked ? '' : 'disabled'
                  }>
                    ${unlocked ? (lang === 'hi' ? 'खेलें' : 'Play') : lang === 'hi' ? 'लॉक्ड' : 'Locked'}
                  </button>
                </div>
              `;
            }).join('')}
          </div>

          <div class="menu-banner-ad">
            AdMob Safe Zone (B1 Menu Banner) — Hidden completely during active flight so touch controls stay 100% clear.
          </div>
        </div>
      </div>
    `;

    uiLayer.querySelector('#lang-btn')?.addEventListener('click', () => {
      save.language = save.language === 'en' ? 'hi' : 'en';
      persistSave(save);
      world.setLanguage(save.language);
      renderUI();
    });
    uiLayer.querySelector('#heroes-btn')?.addEventListener('click', () => {
      screen = 'heroes';
      renderUI();
    });
    uiLayer.querySelector('#codex-btn')?.addEventListener('click', () => {
      screen = 'codex';
      renderUI();
    });
    uiLayer.querySelector('#daily-btn')?.addEventListener('click', async () => {
      const res = await adMob.showRewarded('R5_DAILY_DOUBLE', save.language);
      const reward = res.rewarded ? 80 : 40;
      save.featherShards += reward;
      save.lastDailyClaimIso = new Date().toISOString();
      persistSave(save);
      renderUI();
    });
    uiLayer.querySelectorAll('[data-ch-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = (btn as HTMLElement).dataset.chId;
        const ch = CHAPTERS.find((c) => c.id === id);
        if (!ch) return;
        currentChapter = ch;
        preBlessingArmed = false;
        screen = 'briefing';
        renderUI();
      });
    });
    return;
  }

  if (screen === 'briefing') {
    const canBless = currentChapter.index === 4 || currentChapter.isEndless;
    uiLayer.innerHTML = `
      <div class="screen-overlay">
        <div class="card" style="max-width:560px;">
          <span class="pill">${currentChapter.subtitle[lang]}</span>
          <h2 style="margin-top:8px;">${currentChapter.title[lang]}</h2>
          <p>${currentChapter.objectiveSummary[lang]}</p>
          <div class="tile" style="margin-bottom:14px;">
            <strong>2-Input Controls:</strong>
            <div style="font-size:13px; margin-top:4px;">
              • <strong>Left Screen Drag / WASD:</strong> Steer Pitch &amp; Bank<br/>
              • <strong>Right Button Tap / Space:</strong> Flap (or Wing Gust to deflect)<br/>
              • <strong>Right Button Hold / Space Hold:</strong> Sun Dive (Release to Talon Strike!)
            </div>
          </div>
          <div class="row">
            <button id="start-fly-btn" class="btn btn-primary">${lang === 'hi' ? 'उड़ान भरें' : 'Take Flight'}</button>
            ${
              canBless && !preBlessingArmed
                ? `<button id="bless-ad-btn" class="btn btn-ad">⚡ Watch Ad (R4): Suryatej Blessing (+1 Flap & +20% Talon)</button>`
                : preBlessingArmed
                  ? `<span class="pill">⚡ Suryatej Blessing Active!</span>`
                  : ''
            }
            <button id="back-menu-btn" class="btn">Back</button>
          </div>
        </div>
      </div>
    `;
    uiLayer.querySelector('#start-fly-btn')?.addEventListener('click', () => launchChapter(currentChapter));
    uiLayer.querySelector('#bless-ad-btn')?.addEventListener('click', async () => {
      const res = await adMob.showRewarded('R4_PRE_BLESSING', save.language);
      if (res.rewarded) {
        preBlessingArmed = true;
        renderUI();
      }
    });
    uiLayer.querySelector('#back-menu-btn')?.addEventListener('click', () => {
      screen = 'menu';
      renderUI();
    });
    return;
  }

  if (screen === 'heroes') {
    const heroes = listAllCharacters();
    uiLayer.innerHTML = `
      <div class="screen-overlay">
        <div class="card">
          <div class="between">
            <h2>${lang === 'hi' ? 'पात्र रोस्टर (Modular Hero Registry)' : 'Hero Roster & Jatayu Forms'}</h2>
            <button id="back-btn" class="btn btn-sm">Back</button>
          </div>
          <p>All Jatayu forms share 1 base avian rig. Select any unlocked hero for Endless Sky Trial, or preview upcoming mythology heroes.</p>
          <div class="grid">
            ${heroes
              .map(
                (h) => `
              <div class="tile ${save.selectedHeroId === h.id ? 'selected' : ''} ${h.comingSoon ? 'locked' : ''}">
                <div class="between">
                  <strong>${h.displayName[lang]}</strong>
                  <span class="pill">${h.comingSoon ? 'Next Update' : `${h.visuals.scale}x`}</span>
                </div>
                <div style="font-size:12px; color:#d8c6aa; margin:4px 0 8px;">${h.title[lang]}</div>
                <div style="font-size:11px; margin-bottom:8px;">Cruise: ${h.tuning.vCruise} m/s • Max: ${h.tuning.vMax} m/s</div>
                ${
                  h.comingSoon
                    ? '<span class="pill">Coming Next</span>'
                    : `<button class="btn btn-sm ${save.selectedHeroId === h.id ? 'btn-primary' : ''}" data-hero-id="${h.id}">
                        ${save.selectedHeroId === h.id ? 'Selected' : 'Select for Endless'}
                      </button>`
                }
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
    uiLayer.querySelector('#back-btn')?.addEventListener('click', () => {
      screen = 'menu';
      renderUI();
    });
    uiLayer.querySelectorAll('[data-hero-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        save.selectedHeroId = (btn as HTMLElement).dataset.heroId!;
        persistSave(save);
        renderUI();
      });
    });
    return;
  }

  if (screen === 'codex') {
    const allScrolls = CHAPTERS.flatMap((c) => c.scrolls.map((s) => ({ ch: c.title[lang], s })));
    uiLayer.innerHTML = `
      <div class="screen-overlay">
        <div class="card">
          <div class="between">
            <h2>📜 ${lang === 'hi' ? 'कथा संग्रह (Ramayana Scrolls)' : 'Katha Codex'} (${save.collectedScrollIds.length}/15)</h2>
            <button id="back-btn" class="btn btn-sm">Back</button>
          </div>
          <div class="grid">
            ${allScrolls
              .map(({ ch, s }) => {
                const found = save.collectedScrollIds.includes(s.id);
                return `
                  <div class="tile ${found ? '' : 'locked'}">
                    <span class="pill">${ch}</span>
                    <h3 style="font-size:14px; margin-top:6px;">${found ? s.title[lang] : '??? (Hidden Scroll)'}</h3>
                    <p style="font-size:12px;">${found ? s.lore[lang] : 'Explore the skyways in this chapter to uncover.'}</p>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
    uiLayer.querySelector('#back-btn')?.addEventListener('click', () => {
      screen = 'menu';
      renderUI();
    });
    return;
  }

  if (screen === 'playing') {
    uiLayer.innerHTML = `
      <div class="hud-top">
        <div class="hud-box">
          <div><strong id="hud-title">${currentChapter.title[lang]}</strong></div>
          <div id="hud-obj" style="font-size:12px; color:#ffd78a;"></div>
          <div style="font-size:10px; color:#9de8b8; margin-top:3px;">Jatayu HP</div>
          <div class="bar-wrap"><div id="hp-bar" class="bar-fill" style="width:100%; background:#50d890;"></div></div>
          <div id="heat-wrap" style="display:none; margin-top:4px;">
            <div style="font-size:10px; color:#ff9d78;">Solar Heat</div>
            <div class="bar-wrap"><div id="heat-bar" class="bar-fill" style="width:0%; background:#ff5e36;"></div></div>
          </div>
          <div id="boss-wrap" style="display:none; margin-top:4px;">
            <div id="boss-label" style="font-size:11px; color:#ffad66;"></div>
            <div class="bar-wrap"><div id="boss-bar" class="bar-fill" style="width:100%; background:#ff4b4b;"></div></div>
          </div>
        </div>
        <div class="row">
          <div class="hud-box" id="hud-stats"></div>
          <button id="pause-btn" class="btn btn-sm interactive">⏸ Pause</button>
        </div>
      </div>
      <div id="distance-hud" class="distance-bar-wrap" style="display:none;">
        <div class="between" style="font-size:11px;">
          <span>🦅</span>
          <strong id="distance-label" style="color:#ffd78a;"></strong>
          <span>⛩️</span>
        </div>
        <div class="distance-track"><div id="distance-fill" class="distance-fill" style="width:0%;"></div></div>
      </div>
      <div id="warning-banner" class="warning-banner" style="display:none;"></div>
      <div id="waypoint-arrow" class="waypoint-arrow" style="display:none;">▲</div>
      <div id="dialogue-box" class="dialogue-banner" style="display:none;"></div>
      <div id="glide-ring" class="glide-ring" style="display:none;"></div>
      <div id="glide-knob" class="glide-knob" style="display:none;"></div>
      <div class="controls-hint">Left Drag / WASD: Steer • Right Action / Space: Tap Flap / Hold Sun Dive</div>
      <button id="smart-action-btn" class="action-btn">FLAP / DIVE</button>
    `;

    const actionBtn = uiLayer.querySelector('#smart-action-btn') as HTMLElement;
    controls.bindActionButton(actionBtn);
    uiLayer.querySelector('#pause-btn')?.addEventListener('click', () => {
      world.setPaused(true);
      screen = 'paused';
      renderUI();
    });
    return;
  }

  if (screen === 'paused') {
    const hasMissingScrolls = currentChapter.scrolls.some((s) => !save.collectedScrollIds.includes(s.id));
    uiLayer.innerHTML = `
      <div class="screen-overlay">
        <div class="card" style="max-width:440px;">
          <h2>Paused</h2>
          <div class="row" style="margin:12px 0;">
            <button id="resume-btn" class="btn btn-primary">Resume</button>
            <button id="invert-btn" class="btn">Invert Y: ${save.invertY ? 'ON' : 'OFF'}</button>
            ${
              hasMissingScrolls
                ? `<button id="hint-ad-btn" class="btn btn-ad">📜 Watch Ad (R3): Scroll Hint (60s)</button>`
                : ''
            }
            <button id="quit-btn" class="btn">Main Menu</button>
          </div>
        </div>
      </div>
    `;
    uiLayer.querySelector('#resume-btn')?.addEventListener('click', () => {
      world.setPaused(false);
      screen = 'playing';
      renderUI();
    });
    uiLayer.querySelector('#invert-btn')?.addEventListener('click', () => {
      save.invertY = !save.invertY;
      controls.setInvertY(save.invertY);
      persistSave(save);
      renderUI();
    });
    uiLayer.querySelector('#hint-ad-btn')?.addEventListener('click', async () => {
      const res = await adMob.showRewarded('R3_SCROLL_HINT', save.language);
      if (res.rewarded) {
        world.activateScrollHint();
        world.setPaused(false);
        screen = 'playing';
        renderUI();
      }
    });
    uiLayer.querySelector('#quit-btn')?.addEventListener('click', () => {
      screen = 'menu';
      renderUI();
    });
    return;
  }

  if (screen === 'victory') {
    const hasNext = !currentChapter.isEndless && currentChapter.index < 5;
    const nextIndex = currentChapter.index + 1;
    uiLayer.innerHTML = `
      <div class="screen-overlay">
        <div class="card" style="max-width:500px; text-align:center;">
          <span class="pill">CHAPTER COMPLETE</span>
          <h2 style="margin-top:8px;">${currentChapter.title[lang]}</h2>
          <p>${
            currentChapter.index === 5
              ? 'Jatayu attained supreme Moksha in Shri Ram’s lap. Endless Sky Trial is now yours to soar!'
              : `Earned +${lastVictoryShards} Feather Shards! Total: 🪶 ${save.featherShards}`
          }</p>
          <div class="row" style="justify-content:center; margin:14px 0;">
            ${
              !doubledThisVictory
                ? `<button id="double-ad-btn" class="btn btn-ad">🪶 Watch Ad (R2): +${lastVictoryShards} Extra Shards</button>`
                : `<span class="pill">2x Shards Claimed!</span>`
            }
            ${
              hasNext
                ? `<button id="next-ch-btn" class="btn btn-primary">Next Chapter</button>`
                : ''
            }
            <button id="menu-btn" class="btn">Main Menu</button>
          </div>
        </div>
      </div>
    `;
    uiLayer.querySelector('#double-ad-btn')?.addEventListener('click', async () => {
      const res = await adMob.showRewarded('R2_DOUBLE_SHARDS', save.language);
      if (res.rewarded) {
        doubledThisVictory = true;
        save.featherShards += lastVictoryShards;
        persistSave(save);
        renderUI();
      }
    });
    uiLayer.querySelector('#next-ch-btn')?.addEventListener('click', async () => {
      // Interstitial I1 ONLY between Ch 1->2, Ch 2->3, Ch 3->4 (Never entering Ch 5!)
      await adMob.tryShowInterstitial('I1_CHAPTER_TRANSITION', currentChapter.index, nextIndex, save.language);
      const nextCh = getChapterByIndex(nextIndex);
      currentChapter = nextCh;
      preBlessingArmed = false;
      screen = 'briefing';
      renderUI();
    });
    uiLayer.querySelector('#menu-btn')?.addEventListener('click', async () => {
      if (currentChapter.isEndless) {
        await adMob.tryShowInterstitial('I3_ENDLESS_EXIT', 0, null, save.language);
      }
      screen = 'menu';
      renderUI();
    });
    return;
  }

  if (screen === 'defeat') {
    const canRevive = adMob.canOfferRevive(currentChapter.index);
    uiLayer.innerHTML = `
      <div class="screen-overlay">
        <div class="card" style="max-width:460px; text-align:center;">
          <span class="pill">${
            lastFailReason === 'heat'
              ? 'SOLAR OVERHEAT'
              : lastFailReason === 'crash'
                ? 'MOUNTAIN CRASH'
                : 'FALLEN IN BATTLE'
          }</span>
          <h2 style="margin-top:8px;">${
            lastFailReason === 'crash' ? 'Crashed Into Mountain!' : 'Rise Again, Sky Guardian'
          }</h2>
          <p>${
            currentChapter.isEndless
              ? `Endless Score: ${lastFailScore} (Best: ${save.endlessBestScore})`
              : lastFailReason === 'crash'
                ? 'Restart cleanly or resume from your last checkpoint.'
                : 'Resume immediately from your last checkpoint.'
          }</p>
          <div class="row" style="justify-content:center; margin:14px 0;">
            ${
              canRevive
                ? `<button id="revive-ad-btn" class="btn btn-ad">🪽 Watch Ad (R1): Revive Here (50% HP)</button>`
                : ''
            }
            <button id="restart-ch-btn" class="btn btn-primary">Restart Chapter</button>
            <button id="retry-btn" class="btn">Retry Checkpoint</button>
            <button id="menu-btn" class="btn">Main Menu</button>
          </div>
        </div>
      </div>
    `;
    uiLayer.querySelector('#revive-ad-btn')?.addEventListener('click', async () => {
      const res = await adMob.showRewarded('R1_REVIVE', save.language);
      if (res.rewarded) {
        world.reviveAtCheckpoint();
        screen = 'playing';
        renderUI();
      }
    });
    uiLayer.querySelector('#restart-ch-btn')?.addEventListener('click', async () => {
      await adMob.tryShowInterstitial('I2_RETRY_COOLDOWN', currentChapter.index, currentChapter.index, save.language);
      void launchChapter(currentChapter);
    });
    uiLayer.querySelector('#retry-btn')?.addEventListener('click', async () => {
      await adMob.tryShowInterstitial('I2_RETRY_COOLDOWN', currentChapter.index, currentChapter.index, save.language);
      world.retryFromCheckpoint();
      screen = 'playing';
      renderUI();
    });
    uiLayer.querySelector('#menu-btn')?.addEventListener('click', () => {
      screen = 'menu';
      renderUI();
    });
  }
}

function syncPlayingHud(snap: HudSnapshot): void {
  if (screen !== 'playing') return;

  const objEl = document.getElementById('hud-obj');
  const statsEl = document.getElementById('hud-stats');
  const hpBar = document.getElementById('hp-bar');
  const heatWrap = document.getElementById('heat-wrap');
  const heatBar = document.getElementById('heat-bar');
  const bossWrap = document.getElementById('boss-wrap');
  const bossLabel = document.getElementById('boss-label');
  const bossBar = document.getElementById('boss-bar');
  const dlgBox = document.getElementById('dialogue-box');
  const actionBtn = document.getElementById('smart-action-btn');
  const ring = document.getElementById('glide-ring');
  const knob = document.getElementById('glide-knob');
  const distHud = document.getElementById('distance-hud');
  const distLabel = document.getElementById('distance-label');
  const distFill = document.getElementById('distance-fill');
  const warnBanner = document.getElementById('warning-banner');
  const waypointEl = document.getElementById('waypoint-arrow');

  if (distHud && distLabel && distFill) {
    if (snap.hasFinishLine) {
      distHud.style.display = 'block';
      distLabel.textContent = `${snap.finishLabel} • ${snap.distanceRemainingMeters} m`;
      distFill.style.width = `${Math.round(snap.distanceProgress * 100)}%`;
    } else {
      distHud.style.display = 'none';
    }
  }

  if (warnBanner) {
    if (snap.requirementWarning) {
      warnBanner.style.display = 'block';
      warnBanner.textContent = snap.requirementWarning;
    } else {
      warnBanner.style.display = 'none';
    }
  }

  if (waypointEl) {
    if (snap.hasFinishLine && snap.waypointOffscreen) {
      waypointEl.style.display = 'block';
      waypointEl.style.left = `${Math.round(snap.waypointX * 100)}%`;
      waypointEl.style.top = `${Math.round(snap.waypointY * 100)}%`;
      waypointEl.innerHTML = `<span style="display:inline-block; transform:rotate(${Math.round(
        snap.waypointAngleDeg
      )}deg)">▲</span> ${snap.distanceRemainingMeters}m`;
    } else {
      waypointEl.style.display = 'none';
    }
  }

  if (objEl) {
    if (currentChapter.isEndless) {
      objEl.textContent = `Score: ${snap.endlessScore} • Rings: ${snap.ringsPassed}`;
    } else if (currentChapter.hasBoss) {
      objEl.textContent = `Ravana’s Pushpak Vimana • 📜 ${snap.scrollsCollected}/${snap.scrollsTotal}`;
    } else {
      objEl.textContent = `Wind Rings: ${snap.ringsPassed}/${snap.ringsTarget} • 📜 ${snap.scrollsCollected}/${snap.scrollsTotal}`;
    }
  }
  if (statsEl) {
    statsEl.innerHTML = `⚡ ${snap.speed} m/s &nbsp;|&nbsp; 🪶 Flaps: ${snap.flapCharges}/${snap.maxFlapCharges}${
      snap.scrollHintTimer > 0 ? ` &nbsp;|&nbsp; 📜 Hint: ${snap.scrollHintTimer}s` : ''
    }${snap.inBoundaryWind ? ' &nbsp;|&nbsp; 🌬️ Wind Wall' : ''}`;
  }
  if (hpBar) {
    hpBar.style.width = `${Math.max(0, (snap.hp / snap.maxHp) * 100)}%`;
  }
  if (heatWrap && heatBar) {
    heatWrap.style.display = currentChapter.hasHeatMechanic ? 'block' : 'none';
    heatBar.style.width = `${snap.heat}%`;
  }
  if (bossWrap && bossLabel && bossBar) {
    bossWrap.style.display = currentChapter.hasBoss ? 'block' : 'none';
    bossLabel.textContent = snap.bossPhaseLabel;
    bossBar.style.width = `${Math.max(0, (snap.bossHp / snap.bossMaxHp) * 100)}%`;
  }

  if (dlgBox) {
    if (snap.activeDialogue) {
      dlgBox.style.display = 'block';
      dlgBox.innerHTML = `<div class="dialogue-speaker">${snap.activeDialogue.speaker}</div><div>${snap.activeDialogue.line}</div>`;
    } else {
      dlgBox.style.display = 'none';
    }
  }

  if (actionBtn) {
    actionBtn.classList.toggle('threat', snap.incomingThreatActive);
    actionBtn.classList.toggle('lock', snap.lockTargetActive);
    if (snap.incomingThreatActive) {
      actionBtn.textContent = 'TAP: WING GUST!';
    } else if (snap.lockTargetActive && controls.isHoldingDive()) {
      actionBtn.textContent = 'RELEASE: TALON STRIKE!';
    } else if (controls.isHoldingDive()) {
      actionBtn.textContent = 'SUN DIVING...';
    } else {
      actionBtn.textContent = 'TAP: FLAP\nHOLD: DIVE';
    }
  }

  if (ring && knob) {
    const gp = controls.glidePadVisual;
    ring.style.display = gp.active ? 'block' : 'none';
    knob.style.display = gp.active ? 'block' : 'none';
    if (gp.active) {
      ring.style.left = `${gp.originX}px`;
      ring.style.top = `${gp.originY}px`;
      knob.style.left = `${gp.knobX}px`;
      knob.style.top = `${gp.knobY}px`;
    }
  }
}

renderUI();

// Browsers throttle animation frames in background tabs. Pause active gameplay when
// the page is hidden so returning to the game never applies a huge physics delta.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'playing') {
    world.setPaused(true);
    screen = 'paused';
    renderUI();
  }
});

let lastTime = performance.now();
function loop(now: number): void {
  // Clamp frame delta to keep physics stable after a slow frame or device hiccup.
  const dt = Math.min(Math.max((now - lastTime) / 1000, 0), 0.05);
  lastTime = now;
  const snap = world.update(dt);
  syncPlayingHud(snap);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Compass,
  Download,
  Play,
  RefreshCw,
  Shield,
  Sliders,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  ARENA_ORDER,
  ARENA_SPECS,
  GAME_MODE_SPECS,
  SELECTABLE_TITLE_MODES,
} from '../game/arenas';
import {
  getThreatModifiers,
  MAX_THREAT_LEVEL,
  MIN_THREAT_LEVEL,
  THREAT_UNLOCK_WAVE,
} from '../game/ascension';
import { CLASS_SPECS, SKIN_SPECS } from '../game/career';
import { CHIP_SPECS, MAX_EQUIPPED_CHIPS } from '../game/chips';
import { getDailyChallengeConfig } from '../game/dailyChallenge';
import { GADGET_ORDER, GADGET_SPECS } from '../game/gadgets';
import {
  getClaimableDailyContractsCount,
  getWeeklyTrialConfig,
} from '../game/phase3Meta';
import { isValidCallsign, sanitizeCallsign } from '../game/storage';
import { TACTICAL_GEAR_ORDER, TACTICAL_GEAR_SPECS } from '../game/tacticalGear';
import {
  ArenaId,
  CareerStats,
  DroneId,
  GadgetId,
  GameModeId,
  PermanentUpgradeId,
  SavedRunProgress,
  SkinId,
  SurvivorClassId,
  TacticalChipId,
  TacticalGearId,
  TechLabUpgradeId,
  WeaponCamoId,
  WeaponId,
  WeatherToggleId,
} from '../game/types';
import { CLASS_TACTICAL_SPECS, hasClassTactical } from '../game/ultimates';
import { APP_VERSION } from '../game/version';
import {
  SELECTABLE_WEATHER_ORDER,
  SELECTABLE_WEATHER_SPECS,
} from '../game/weather';
import { IS_CRAZYGAMES } from '../services/crazygames';
import { AppUpdateInfo } from '../services/updateChecker';
import { BestiaryPanel } from './BestiaryPanel';
import { SkinsPanel } from './SkinsPanel';
import { WorkshopPanel } from './WorkshopPanel';

type DrawerId = 'missions' | 'loadout' | 'skins' | 'intel' | null;

interface TitleScreenProps {
  highScore: number;
  savedProgress: SavedRunProgress | null;
  equippedGear: TacticalGearId;
  equippedGadget: GadgetId;
  arena: ArenaId;
  mode: GameModeId;
  callsign: string;
  clanTag: string;
  isOnline: boolean;
  career: CareerStats;
  appUpdate: AppUpdateInfo | null;
  adBusy: boolean;
  adNotice: { kind: 'ok' | 'info'; text: string } | null;
  onWatchAdBonusScrap: () => void;
  onTriggerWebUpdate: () => void;
  onChangeCallsign: (raw: string) => void;
  onSelectArena: (id: ArenaId) => void;
  onSelectMode: (id: GameModeId) => void;
  onEquipGear: (id: TacticalGearId) => void;
  onEquipGadget: (id: GadgetId) => void;
  onOpenSettings: () => void;
  onOpenLeaderboard: () => void;
  onSkinPreviewChange: (active: boolean, skinId?: SkinId) => void;
  onEquipSkin: (skinId: SkinId) => void;
  onSelectClass: (classId: SurvivorClassId) => void;
  onBuyPermanentUpgrade: (id: PermanentUpgradeId) => void;
  onBuyTechLabUpgrade: (id: TechLabUpgradeId) => void;
  onClaimDailyContract: (contractId: string) => void;
  onEquipWeaponCamo: (weaponId: WeaponId, camoId: WeaponCamoId) => void;
  onUnlockArmoryWeapon: (weaponId: WeaponId) => void;
  onSelectOrUnlockDrone: (droneId: DroneId) => void;
  onToggleChip: (chipId: TacticalChipId) => void;
  onSelectThreatLevel: (tier: number) => void;
  onSelectWeatherPreset: (preset: WeatherToggleId) => void;
  onStartFromBeginning: () => void;
  onStartDailyRun: () => void;
  onResumeInterrupted: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  highScore,
  savedProgress,
  equippedGear,
  equippedGadget,
  arena,
  mode,
  callsign,
  clanTag,
  isOnline,
  career,
  appUpdate,
  adBusy,
  adNotice,
  onWatchAdBonusScrap,
  onTriggerWebUpdate,
  onChangeCallsign,
  onSelectArena,
  onSelectMode,
  onEquipGear,
  onEquipGadget,
  onOpenSettings,
  onOpenLeaderboard,
  onSkinPreviewChange,
  onEquipSkin,
  onSelectClass,
  onBuyPermanentUpgrade,
  onBuyTechLabUpgrade,
  onClaimDailyContract,
  onEquipWeaponCamo,
  onUnlockArmoryWeapon,
  onSelectOrUnlockDrone,
  onToggleChip,
  onSelectThreatLevel,
  onSelectWeatherPreset,
  onStartFromBeginning,
  onStartDailyRun,
  onResumeInterrupted,
}) => {
  const [drawer, setDrawer] = useState<DrawerId>(null);
  const [previewSkinId, setPreviewSkinId] = useState<SkinId>(career.equippedSkinId);
  const [callsignDraft, setCallsignDraft] = useState(callsign);

  useEffect(() => {
    setCallsignDraft(callsign);
  }, [callsign]);

  useEffect(() => {
    setPreviewSkinId(career.equippedSkinId);
  }, [career.equippedSkinId]);

  useEffect(() => {
    if (drawer === 'skins') {
      onSkinPreviewChange(true, previewSkinId);
    } else {
      onSkinPreviewChange(false);
    }
    return () => {
      onSkinPreviewChange(false);
    };
  }, [drawer, previewSkinId, onSkinPreviewChange]);

  const canResume =
    savedProgress !== null && savedProgress.activeInterrupted !== false;
  const activeGearSpec = TACTICAL_GEAR_SPECS[equippedGear];
  const activeGadgetSpec = GADGET_SPECS[equippedGadget];
  const activeClassSpec = CLASS_SPECS[career.selectedClass];
  const activeClassTac = CLASS_TACTICAL_SPECS[career.selectedClass];
  const classHasTac = hasClassTactical(career.selectedClass);
  const activeSkinSpec = SKIN_SPECS[career.equippedSkinId];
  const activeArenaSpec = ARENA_SPECS[arena];
  const activeModeId: GameModeId = mode === 'daily' ? 'normal' : mode;
  const activeModeSpec = GAME_MODE_SPECS[activeModeId];
  const threatMods = getThreatModifiers(career.selectedThreatLevel);
  const dailyConfig = getDailyChallengeConfig();
  const weeklyTrial = getWeeklyTrialConfig();
  const claimableContracts = getClaimableDailyContractsCount(career.dailyContracts);
  const callsignValid = isValidCallsign(callsignDraft);
  const isSkinsDrawer = drawer === 'skins';

  const toggleDrawer = (id: Exclude<DrawerId, null>) => {
    setDrawer((prev) => (prev === id ? null : id));
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex h-[100dvh] max-h-[100dvh] flex-col justify-between overflow-hidden px-3 sm:px-6">
      {/* Subtle cinematic top & bottom edge vignette so the Live 3D Title Diorama commands the center */}
      {!isSkinsDrawer && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10"
          style={{
            background:
              'linear-gradient(180deg, rgba(6, 9, 15, 0.72) 0%, rgba(6, 9, 15, 0.08) 28%, rgba(6, 9, 15, 0.06) 66%, rgba(6, 9, 15, 0.84) 100%)',
          }}
        />
      )}

      {/* Top Minimal Tactical Header */}
      <div
        data-testid="title-top-bar"
        className="pointer-events-auto flex shrink-0 flex-wrap items-center justify-between gap-2 pt-[max(10px,env(safe-area-inset-top))] pb-1 sm:pt-[max(18px,env(safe-area-inset-top))]"
      >
        <div className="flex items-center gap-2">
          <div className="font-mono-tabular hud-text-shadow text-[11px] font-bold tracking-widest text-slate-300 uppercase sm:text-xs">
            v{APP_VERSION.replace(/^v/i, '')}
          </div>
          {isOnline && (
            <span
              data-testid="title-online-status"
              className="inline-flex items-center gap-1 rounded border border-emerald-500/40 bg-slate-950/80 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-emerald-400 uppercase"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span>Online</span>
            </span>
          )}
          <span className="font-mono-tabular hidden rounded border border-slate-700/75 bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-slate-200 uppercase sm:inline-block">
            {clanTag ? `[${clanTag}] ` : ''}
            {callsign}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {highScore > 0 && (
            <div className="font-mono-tabular hud-text-shadow rounded-lg border border-amber-500/35 bg-slate-950/80 px-2 py-1 text-[11px] font-bold tracking-wider text-amber-400 uppercase">
              Best · {highScore.toLocaleString()}
            </div>
          )}
          <div
            data-testid="title-scrap-badge"
            className="font-mono-tabular rounded-lg border border-cyan-500/40 bg-slate-950/85 px-2.5 py-1 text-[11px] font-extrabold text-cyan-300"
          >
            {career.scrap} SCRAP
          </div>
          <button
            type="button"
            data-testid="open-leaderboard"
            aria-label="Open Top 20 Leaderboard"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLeaderboard();
            }}
            className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-500/65 bg-slate-950/88 px-2.5 py-1 text-[11px] font-extrabold tracking-wider text-amber-300 uppercase transition-colors hover:bg-amber-500/20"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span>Top 20</span>
          </button>
          <button
            type="button"
            data-testid="open-settings"
            aria-label="Open Settings"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700/85 bg-slate-950/88 px-2.5 py-1 text-[11px] font-bold tracking-wider text-slate-200 uppercase transition-colors hover:border-slate-500 hover:text-white"
          >
            <Sliders className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </div>

      {/* Update Banners (APK hidden on CrazyGames builds) */}
      {((!IS_CRAZYGAMES && appUpdate && appUpdate.platform === 'APK') ||
        (appUpdate && appUpdate.platform === 'WEB')) && (
        <div className="pointer-events-auto mt-1 flex justify-center">
          {!IS_CRAZYGAMES && appUpdate && appUpdate.platform === 'APK' && (
            <div
              data-testid="android-update-banner"
              className="flex max-w-lg flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-400/75 bg-amber-950/90 px-3.5 py-1.5 text-xs shadow-lg"
            >
              <span className="font-extrabold tracking-wide text-amber-300 uppercase">
                Update Available ({appUpdate.latestVersion})
              </span>
              <a
                href={appUpdate.downloadUrl}
                target="_blank"
                rel="noreferrer"
                className="flex min-h-[32px] items-center gap-1 rounded-lg bg-amber-400 px-3 py-1 text-[11px] font-extrabold tracking-wider text-slate-950 uppercase hover:bg-amber-300"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </a>
            </div>
          )}

          {appUpdate && appUpdate.platform === 'WEB' && (
            <button
              type="button"
              data-testid="web-update-banner"
              onClick={(e) => {
                e.currentTarget.blur();
                onTriggerWebUpdate();
              }}
              className="flex max-w-lg cursor-pointer items-center gap-3 rounded-xl border border-cyan-400/75 bg-cyan-950/90 px-3.5 py-1.5 text-left text-xs shadow-lg hover:bg-cyan-900/90"
            >
              <span className="font-extrabold tracking-wide text-cyan-200 uppercase">
                v{appUpdate.latestVersion.replace(/^v/i, '')} UPDATE LIVE — TAP TO RELOAD
              </span>
              <RefreshCw className="h-3.5 w-3.5 text-cyan-300" />
            </button>
          )}
        </div>
      )}

      {/* Middle Stage: Unobstructed Live 3D Title Diorama + Collapsible Edge Drawers */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        {/* Sleek Collapsible Edge Icon Rail (Right Edge on Desktop, Top-Right/Side Compact) */}
        <div
          data-testid="title-edge-drawer-rail"
          className="pointer-events-auto fixed top-1/2 right-2.5 z-40 flex -translate-y-1/2 flex-col gap-2 sm:right-5"
        >
          <button
            type="button"
            data-testid="drawer-btn-missions"
            aria-label="Mission & Arena Select"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleDrawer('missions');
            }}
            className={`group flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded-xl border transition-all sm:h-14 sm:w-16 ${
              drawer === 'missions'
                ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.45)]'
                : 'border-slate-700/85 bg-[#090D16]/90 text-slate-200 hover:border-amber-400/70 hover:text-amber-200'
            }`}
          >
            <Compass className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="mt-0.5 text-[8px] font-extrabold tracking-wider uppercase sm:text-[9px]">
              Arena
            </span>
          </button>

          <button
            type="button"
            data-testid="drawer-btn-loadout"
            aria-label="Classes, Loadout & Tech Lab"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleDrawer('loadout');
            }}
            className={`relative flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded-xl border transition-all sm:h-14 sm:w-16 ${
              drawer === 'loadout'
                ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.45)]'
                : 'border-slate-700/85 bg-[#090D16]/90 text-slate-200 hover:border-amber-400/70 hover:text-amber-200'
            }`}
          >
            <Shield className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="mt-0.5 text-[8px] font-extrabold tracking-wider uppercase sm:text-[9px]">
              Loadout
            </span>
            {claimableContracts > 0 && (
              <span
                data-testid="contracts-claimable-dot"
                className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-amber-400"
              />
            )}
          </button>

          <button
            type="button"
            data-testid="drawer-btn-skins"
            aria-label="Operative Skins Showcase"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleDrawer('skins');
            }}
            className={`flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded-xl border transition-all sm:h-14 sm:w-16 ${
              drawer === 'skins'
                ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.45)]'
                : 'border-slate-700/85 bg-[#090D16]/90 text-slate-200 hover:border-amber-400/70 hover:text-amber-200'
            }`}
          >
            <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="mt-0.5 text-[8px] font-extrabold tracking-wider uppercase sm:text-[9px]">
              Skins
            </span>
          </button>

          <button
            type="button"
            data-testid="drawer-btn-intel"
            aria-label="Bestiary & Weapon Camos"
            onClick={(e) => {
              e.currentTarget.blur();
              toggleDrawer('intel');
            }}
            className={`flex h-12 w-12 cursor-pointer flex-col items-center justify-center rounded-xl border transition-all sm:h-14 sm:w-16 ${
              drawer === 'intel'
                ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.45)]'
                : 'border-slate-700/85 bg-[#090D16]/90 text-slate-200 hover:border-amber-400/70 hover:text-amber-200'
            }`}
          >
            <BookOpen className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="mt-0.5 text-[8px] font-extrabold tracking-wider uppercase sm:text-[9px]">
              Intel
            </span>
          </button>
        </div>

        {/* Collapsible Drawer Overlays */}
        {drawer === 'missions' && (
          <div
            data-testid="drawer-panel-missions"
            className="pointer-events-auto mr-14 ml-1 flex max-h-[76dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-700/85 shadow-[0_0_48px_rgba(0,0,0,0.7)] sm:mr-20"
            style={{ backgroundColor: 'rgba(9, 13, 22, 0.94)' }}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-amber-400" />
                <span className="font-display text-sm font-extrabold tracking-wider text-white uppercase">
                  Mission &amp; Arena Deployment
                </span>
              </div>
              <button
                type="button"
                aria-label="Close Arena Drawer"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setDrawer(null);
                }}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 overflow-y-auto p-3.5 sm:p-4">
              {/* Callsign */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2">
                <label
                  htmlFor="callsign-input"
                  className="text-[10px] font-extrabold tracking-wider text-slate-400 uppercase"
                >
                  Operative Callsign
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="callsign-input"
                    data-testid="callsign-input"
                    type="text"
                    maxLength={15}
                    value={callsignDraft}
                    onChange={(e) => {
                      const sanitized = sanitizeCallsign(e.target.value);
                      setCallsignDraft(sanitized);
                      if (isValidCallsign(sanitized)) {
                        onChangeCallsign(sanitized.trim());
                      }
                    }}
                    onBlur={() => {
                      const trimmed = callsignDraft.trim();
                      if (!isValidCallsign(trimmed)) {
                        setCallsignDraft(callsign);
                      } else {
                        setCallsignDraft(trimmed);
                        onChangeCallsign(trimmed);
                      }
                    }}
                    className="font-mono-tabular h-8 w-40 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-bold tracking-wide text-amber-300 focus:border-amber-400 focus:outline-none"
                    placeholder="SURVIVOR 01"
                  />
                  {!callsignValid && (
                    <span className="text-[10px] font-bold text-rose-400">
                      Min 3
                    </span>
                  )}
                </div>
              </div>

              {/* Arena Select */}
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
                  <span className="text-slate-400">Arena Zone</span>
                  <span className="text-amber-300">{activeArenaSpec.subtitle}</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {ARENA_ORDER.map((id) => {
                    const spec = ARENA_SPECS[id];
                    const active = id === arena;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`title-arena-${id}`}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSelectArena(id);
                        }}
                        className={`min-h-[34px] cursor-pointer rounded-lg border px-2 py-1 text-[10px] font-extrabold tracking-wide uppercase transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-700/75 bg-slate-900/75 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {spec.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Combat Mode */}
              <div>
                <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
                  <span className="text-slate-400">Combat Mode</span>
                  <span style={{ color: activeModeSpec.accentHex }}>
                    {activeModeSpec.description}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {SELECTABLE_TITLE_MODES.map((id) => {
                    const spec = GAME_MODE_SPECS[id];
                    const active = id === activeModeId;
                    return (
                      <button
                        key={id}
                        type="button"
                        data-testid={`title-mode-${id}`}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSelectMode(id);
                        }}
                        className={`min-h-[32px] cursor-pointer rounded-lg border px-2 py-1 text-[10px] font-extrabold tracking-wide uppercase transition-colors ${
                          active
                            ? 'border-sky-400 bg-sky-500/20 text-white'
                            : 'border-slate-700/75 bg-slate-900/75 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {spec.shortLabel}
                      </button>
                    );
                  })}
                </div>
                {activeModeId === 'weekly' && (
                  <div
                    data-testid="weekly-mutator-preview"
                    className="mt-1.5 rounded-lg border px-2.5 py-1.5 text-[10px]"
                    style={{
                      borderColor: `${weeklyTrial.spec.accentHex}88`,
                      backgroundColor: 'rgba(15, 23, 42, 0.85)',
                    }}
                  >
                    <span className="font-extrabold text-white uppercase">
                      {weeklyTrial.weekKey} · {weeklyTrial.spec.name}:{' '}
                    </span>
                    <span className="text-slate-300">{weeklyTrial.spec.description}</span>
                  </div>
                )}
              </div>

              {/* Threat Ascension & Weather Preset */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
                    <span className="text-slate-400">Threat Level</span>
                    <span className="font-mono-tabular text-rose-300">
                      T{threatMods.tier} · {threatMods.scrapMultiplier.toFixed(2)}x Scrap
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    {Array.from(
                      { length: MAX_THREAT_LEVEL - MIN_THREAT_LEVEL + 1 },
                      (_, idx) => MIN_THREAT_LEVEL + idx,
                    ).map((tier) => {
                      const unlocked = tier <= career.maxThreatUnlocked;
                      const active = tier === career.selectedThreatLevel;
                      return (
                        <button
                          key={tier}
                          type="button"
                          data-testid={`title-threat-${tier}`}
                          disabled={!unlocked}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            if (unlocked) onSelectThreatLevel(tier);
                          }}
                          className={`font-mono-tabular min-h-[28px] rounded border px-1 py-0.5 text-[10px] font-extrabold uppercase ${
                            active
                              ? 'cursor-pointer border-rose-400 bg-rose-500/25 text-rose-200'
                              : unlocked
                                ? 'cursor-pointer border-slate-700/80 bg-slate-900/75 text-slate-300 hover:border-slate-500'
                                : 'cursor-not-allowed border-slate-800/70 bg-slate-950/70 text-slate-600'
                          }`}
                        >
                          T{tier}
                        </button>
                      );
                    })}
                  </div>
                  {career.maxThreatUnlocked < MAX_THREAT_LEVEL && (
                    <div className="mt-1 text-[9px] text-slate-400">
                      Clear W{THREAT_UNLOCK_WAVE} on T{career.maxThreatUnlocked} to unlock T
                      {career.maxThreatUnlocked + 1}
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="weather-preset-select"
                    className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase"
                  >
                    <span className="text-slate-400">Weather</span>
                    <span
                      className="font-mono-tabular"
                      style={{
                        color:
                          SELECTABLE_WEATHER_SPECS[career.selectedWeatherPreset]
                            .accentHex,
                      }}
                    >
                      {SELECTABLE_WEATHER_SPECS[career.selectedWeatherPreset].label}
                    </span>
                  </label>
                  <select
                    id="weather-preset-select"
                    data-testid="title-weather-select"
                    value={career.selectedWeatherPreset}
                    onChange={(e) => {
                      onSelectWeatherPreset(e.target.value as WeatherToggleId);
                      e.currentTarget.blur();
                    }}
                    className="font-mono-tabular h-8 w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-950 px-2 text-[11px] font-bold text-sky-200 focus:border-sky-400 focus:outline-none"
                  >
                    {SELECTABLE_WEATHER_ORDER.map((wId) => (
                      <option key={wId} value={wId}>
                        {SELECTABLE_WEATHER_SPECS[wId].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Daily Seeded Challenge */}
              <div
                data-testid="daily-challenge-card"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/50 bg-amber-950/25 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-amber-300 uppercase">
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>Daily Seed ({dailyConfig.dateKey})</span>
                  </div>
                  <div className="mt-0.5 text-[11px] font-bold text-white">
                    {ARENA_SPECS[dailyConfig.arena].name} · {dailyConfig.mutator.name}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="start-daily-run"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onStartDailyRun();
                  }}
                  className="min-h-[34px] shrink-0 cursor-pointer rounded-lg border border-amber-400 bg-amber-500/20 px-3 py-1 text-[11px] font-extrabold tracking-wider text-amber-200 uppercase hover:bg-amber-500 hover:text-slate-950"
                >
                  Play Daily
                </button>
              </div>
            </div>
          </div>
        )}

        {drawer === 'loadout' && (
          <div
            data-testid="drawer-panel-loadout"
            className="pointer-events-auto mr-14 ml-1 flex max-h-[78dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700/85 shadow-[0_0_48px_rgba(0,0,0,0.72)] sm:mr-20"
            style={{ backgroundColor: 'rgba(9, 13, 22, 0.95)' }}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-amber-400" />
                <span className="font-display text-sm font-extrabold tracking-wider text-white uppercase">
                  Classes, Gear, Chips &amp; Tech Lab
                </span>
              </div>
              <button
                type="button"
                aria-label="Close Loadout Drawer"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setDrawer(null);
                }}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-3 overflow-y-auto p-3">
              {/* Quick Gear & Gadget Bar */}
              <div className="grid grid-cols-1 gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-2.5 sm:grid-cols-2">
                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
                    <span className="text-slate-400">Tactical Gear [G]</span>
                    <span className="font-mono-tabular text-cyan-300">
                      {activeGearSpec.name}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {TACTICAL_GEAR_ORDER.map((id) => {
                      const spec = TACTICAL_GEAR_SPECS[id];
                      const active = id === equippedGear;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`title-gear-${id}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onEquipGear(id);
                          }}
                          className={`min-h-[30px] cursor-pointer rounded-lg border px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${
                            active
                              ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                              : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {spec.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] font-bold tracking-wider uppercase">
                    <span className="text-slate-400">
                      Gadget [{classHasTac ? 'F' : 'E'}]
                    </span>
                    <span className="font-mono-tabular text-amber-300">
                      {activeGadgetSpec.name}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {GADGET_ORDER.map((id) => {
                      const spec = GADGET_SPECS[id];
                      const active = id === equippedGadget;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`title-gadget-${id}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onEquipGadget(id);
                          }}
                          className={`min-h-[30px] cursor-pointer rounded-lg border px-1 py-0.5 text-[9px] font-bold tracking-wide uppercase ${
                            active
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-slate-700/70 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          {spec.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <WorkshopPanel
                career={career}
                adBusy={adBusy}
                adNotice={adNotice}
                onWatchAdBonusScrap={onWatchAdBonusScrap}
                onSelectClass={onSelectClass}
                onBuyPermanentUpgrade={onBuyPermanentUpgrade}
                onBuyTechLabUpgrade={onBuyTechLabUpgrade}
                onClaimDailyContract={onClaimDailyContract}
                onUnlockArmoryWeapon={onUnlockArmoryWeapon}
                onSelectOrUnlockDrone={onSelectOrUnlockDrone}
                onToggleChip={onToggleChip}
              />
            </div>
          </div>
        )}

        {drawer === 'skins' && (
          <div
            data-testid="drawer-panel-skins"
            className="pointer-events-auto mt-auto mr-14 mb-2 flex w-full max-w-4xl flex-col gap-1.5 sm:mr-20"
          >
            <div className="flex justify-end">
              <button
                type="button"
                aria-label="Close Skins Showcase"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setDrawer(null);
                }}
                className="flex cursor-pointer items-center gap-1 rounded-lg border border-slate-700 bg-slate-950/90 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-slate-200 uppercase hover:border-amber-400"
              >
                <X className="h-3.5 w-3.5" />
                <span>Close Skins</span>
              </button>
            </div>
            <SkinsPanel
              career={career}
              previewSkinId={previewSkinId}
              adBusy={adBusy}
              adNotice={adNotice}
              onWatchAdBonusScrap={onWatchAdBonusScrap}
              onPreview={(skinId) => setPreviewSkinId(skinId)}
              onEquip={onEquipSkin}
            />
          </div>
        )}

        {drawer === 'intel' && (
          <div
            data-testid="drawer-panel-intel"
            className="pointer-events-auto mr-14 ml-1 flex max-h-[78dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700/85 shadow-[0_0_48px_rgba(0,0,0,0.72)] sm:mr-20"
            style={{ backgroundColor: 'rgba(9, 13, 22, 0.95)' }}
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-amber-400" />
                <span className="font-display text-sm font-extrabold tracking-wider text-white uppercase">
                  Bestiary &amp; Weapon Mastery Camos
                </span>
              </div>
              <button
                type="button"
                aria-label="Close Intel Drawer"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setDrawer(null);
                }}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-3">
              <BestiaryPanel
                career={career}
                onEquipWeaponCamo={onEquipWeaponCamo}
              />
            </div>
          </div>
        )}
      </div>

      {/* Center-Bottom Flagship Hero Lockup + One-Click Glowing PLAY CTA */}
      {!drawer && (
        <div
          data-testid="title-bottom-action-bar"
          className="pointer-events-auto mx-auto flex w-full max-w-2xl shrink-0 flex-col items-center gap-2.5 pb-[max(18px,env(safe-area-inset-bottom))] text-center sm:gap-3 sm:pb-[max(26px,env(safe-area-inset-bottom))]"
        >
          {/* Stylized SVG Emblem + Title Lockup */}
          <div className="flex flex-col items-center">
            <div className="mb-1 flex items-center gap-2">
              <svg
                viewBox="0 0 48 48"
                className="h-6 w-6 shrink-0 text-amber-400 sm:h-8 sm:w-8"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeOpacity="0.9"
                />
                <circle cx="24" cy="24" r="11" stroke="#38bdf8" strokeWidth="2" />
                <line x1="24" y1="2" x2="24" y2="11" stroke="currentColor" strokeWidth="2.5" />
                <line x1="24" y1="37" x2="24" y2="46" stroke="currentColor" strokeWidth="2.5" />
                <line x1="2" y1="24" x2="11" y2="24" stroke="currentColor" strokeWidth="2.5" />
                <line x1="37" y1="24" x2="46" y2="24" stroke="currentColor" strokeWidth="2.5" />
                <circle cx="24" cy="24" r="3.2" fill="#f59e0b" />
              </svg>
              <span className="font-mono-tabular hud-text-shadow text-[11px] font-extrabold tracking-[0.22em] text-amber-400 uppercase sm:text-xs">
                {activeArenaSpec.shortLabel} · {activeClassSpec.name} · T{threatMods.tier}
              </span>
            </div>

            <h1 className="font-display hud-text-shadow text-3xl leading-none font-black tracking-tight text-white uppercase sm:text-5xl md:text-6xl">
              Nightfall{' '}
              <span className="text-amber-400">Courtyard</span>
            </h1>

            <div className="font-mono-tabular hud-text-shadow mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[10px] font-bold tracking-wider text-slate-300 uppercase sm:text-[11px]">
              <span>{activeModeSpec.shortLabel} Mode</span>
              <span className="text-slate-600">•</span>
              <span>{activeSkinSpec.name}</span>
              {activeClassTac && (
                <>
                  <span className="text-slate-600">•</span>
                  <span className="text-cyan-300">
                    [E] {activeClassTac.shortLabel}
                  </span>
                </>
              )}
              {career.equippedChips.length > 0 && (
                <>
                  <span className="text-slate-600">•</span>
                  <span className="text-indigo-300">
                    Chips {career.equippedChips.length}/{MAX_EQUIPPED_CHIPS} (
                    {career.equippedChips.map((id) => CHIP_SPECS[id].name).join(', ')})
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Resume Interrupted Run Banner (if available) */}
          {canResume && (
            <button
              type="button"
              data-testid="resume-interrupted-run"
              onClick={(e) => {
                e.currentTarget.blur();
                onResumeInterrupted();
              }}
              className="w-full max-w-md cursor-pointer rounded-xl border border-cyan-400/80 bg-[#082032]/92 px-4 py-2 text-center shadow-[0_0_24px_rgba(34,211,238,0.28)] transition-colors hover:border-cyan-300 hover:bg-[#0c2d44]"
            >
              <div className="text-xs font-extrabold tracking-wider text-cyan-200 uppercase">
                Resume Interrupted Wave {savedProgress.lastWave} · Score {savedProgress.score}
              </div>
            </button>
          )}

          {/* Bold Glowing Front-and-Center PLAY Button */}
          <div className="flex w-full max-w-md items-center justify-center gap-2.5">
            <button
              type="button"
              data-start="true"
              data-testid="start-beginning"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartFromBeginning();
              }}
              className="group flex min-h-[54px] w-full max-w-[280px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-300/90 bg-amber-500 px-8 py-3 text-base font-black tracking-[0.18em] text-slate-950 uppercase shadow-[0_0_38px_rgba(245,158,11,0.58)] transition-all hover:scale-[1.02] hover:bg-amber-400 hover:shadow-[0_0_48px_rgba(245,158,11,0.75)] active:scale-[0.98] sm:min-h-[58px] sm:text-lg"
            >
              <Play className="h-5 w-5 fill-slate-950 text-slate-950 transition-transform group-hover:translate-x-0.5" />
              <span>Play</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

import { GamePhase } from '../game/types';

export const IS_CRAZYGAMES = true;
export const BASIC_LAUNCH = true;
export const ADS_ENABLED = IS_CRAZYGAMES && !BASIC_LAUNCH;
export const AD_SCRAP_REWARD = 200;
export const MIDGAME_AD_EVERY_N_RESTARTS = 2;

export interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: unknown) => void;
}

export interface CrazyGamesGameSettings {
  muteAudio?: boolean;
  disableChat?: boolean;
}

export interface CrazyGamesSdkV3 {
  init: () => Promise<void>;
  environment?: string;
  game?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    settings?: CrazyGamesGameSettings;
    addSettingsChangeListener?: (
      callback: (settings: CrazyGamesGameSettings) => void,
    ) => void;
    removeSettingsChangeListener?: (
      callback: (settings: CrazyGamesGameSettings) => void,
    ) => void;
  };
  ad?: {
    requestAd?: (
      type: 'midgame' | 'rewarded',
      callbacks?: CrazyGamesAdCallbacks,
    ) => void;
    hasAdblock?: () => Promise<boolean>;
  };
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSdkV3;
    };
  }
}

export interface MidgameAdResult {
  shown: boolean;
  reason:
    | 'finished'
    | 'error'
    | 'cadence_skip'
    | 'sdk_unavailable'
    | 'busy'
    | 'basic_launch_disabled';
}

export interface RewardedAdResult {
  rewarded: boolean;
  reason:
    | 'finished'
    | 'error'
    | 'sdk_unavailable'
    | 'busy'
    | 'basic_launch_disabled';
}

type AudioMuteListener = (muted: boolean) => void;

let sdkInitPromise: Promise<boolean> | null = null;
let sdkReady = false;
let gameplayActive = false;
let adInProgress = false;
let sdkSettingsMuted = false;
let playAgainCount = 0;
let settingsListenerRegistered = false;

const audioMuteListeners = new Set<AudioMuteListener>();

function getSdk(): CrazyGamesSdkV3 | null {
  if (typeof window === 'undefined') return null;
  return window.CrazyGames?.SDK ?? null;
}

function getEffectiveAdMute(): boolean {
  return adInProgress || sdkSettingsMuted;
}

function emitAdMuteState(): void {
  const muted = getEffectiveAdMute();
  for (const listener of audioMuteListeners) {
    try {
      listener(muted);
    } catch {
      // Never let a listener failure break ad lifecycle
    }
  }
}

function handleSdkSettingsChange(settings: CrazyGamesGameSettings): void {
  if (typeof settings?.muteAudio === 'boolean') {
    sdkSettingsMuted = settings.muteAudio;
    emitAdMuteState();
  }
}

export function subscribeAdAudioMute(listener: AudioMuteListener): () => void {
  audioMuteListeners.add(listener);
  try {
    listener(getEffectiveAdMute());
  } catch {
    // ignore listener error
  }
  return () => {
    audioMuteListeners.delete(listener);
  };
}

export function isCrazyGamesSdkReady(): boolean {
  return sdkReady && getSdk() !== null;
}

export function isAdCurrentlyPlaying(): boolean {
  return adInProgress;
}

export async function initCrazyGames(): Promise<boolean> {
  if (!IS_CRAZYGAMES) return false;
  if (sdkInitPromise) return sdkInitPromise;

  sdkInitPromise = (async () => {
    const sdk = getSdk();
    if (!sdk || typeof sdk.init !== 'function') {
      sdkReady = false;
      return false;
    }

    try {
      await sdk.init();
      sdkReady = true;

      try {
        if (typeof sdk.game?.settings?.muteAudio === 'boolean') {
          sdkSettingsMuted = sdk.game.settings.muteAudio;
          emitAdMuteState();
        }
        if (
          !settingsListenerRegistered &&
          typeof sdk.game?.addSettingsChangeListener === 'function'
        ) {
          sdk.game.addSettingsChangeListener(handleSdkSettingsChange);
          settingsListenerRegistered = true;
        }
      } catch {
        // Ignore optional settings listener failures
      }

      return true;
    } catch {
      sdkReady = false;
      return false;
    }
  })();

  return sdkInitPromise;
}

export function isCombatActiveForSdk(params: {
  phase: GamePhase;
  hasPerkDraft: boolean;
  hasWeaponDraft: boolean;
  upgradesOpen: boolean;
}): boolean {
  return (
    params.phase === 'playing' &&
    !params.hasPerkDraft &&
    !params.hasWeaponDraft &&
    !params.upgradesOpen
  );
}

export function notifyGameplayStart(): void {
  if (!IS_CRAZYGAMES || gameplayActive) return;
  gameplayActive = true;
  if (!sdkReady) return;
  try {
    getSdk()?.game?.gameplayStart?.();
  } catch {
    // Graceful fallback if SDK blocked or unavailable
  }
}

export function notifyGameplayStop(): void {
  if (!IS_CRAZYGAMES || !gameplayActive) return;
  gameplayActive = false;
  if (!sdkReady) return;
  try {
    getSdk()?.game?.gameplayStop?.();
  } catch {
    // Graceful fallback if SDK blocked or unavailable
  }
}

export function syncGameplayLifecycle(isActiveCombat: boolean): void {
  if (isActiveCombat) {
    notifyGameplayStart();
  } else {
    notifyGameplayStop();
  }
}

export function triggerHappytime(): void {
  if (!IS_CRAZYGAMES || !sdkReady) return;
  try {
    getSdk()?.game?.happytime?.();
  } catch {
    // Graceful fallback if SDK blocked or unavailable
  }
}

export function shouldShowMidgameAdOnPlayAgain(clickCount: number): boolean {
  return (
    clickCount > 0 && clickCount % MIDGAME_AD_EVERY_N_RESTARTS === 0
  );
}

export async function requestMidgameAd(options?: {
  ignoreBasicLaunch?: boolean;
}): Promise<MidgameAdResult> {
  if (!IS_CRAZYGAMES) {
    return { shown: false, reason: 'sdk_unavailable' };
  }
  if (BASIC_LAUNCH && !options?.ignoreBasicLaunch) {
    return { shown: false, reason: 'basic_launch_disabled' };
  }
  if (adInProgress) {
    return { shown: false, reason: 'busy' };
  }

  if (!sdkReady) {
    await initCrazyGames();
  }

  const sdk = getSdk();
  if (!sdkReady || !sdk?.ad?.requestAd) {
    return { shown: false, reason: 'sdk_unavailable' };
  }

  notifyGameplayStop();

  return new Promise<MidgameAdResult>((resolve) => {
    let settled = false;
    const finish = (result: MidgameAdResult) => {
      if (settled) return;
      settled = true;
      adInProgress = false;
      emitAdMuteState();
      resolve(result);
    };

    try {
      sdk.ad?.requestAd?.('midgame', {
        adStarted: () => {
          adInProgress = true;
          emitAdMuteState();
        },
        adFinished: () => {
          finish({ shown: true, reason: 'finished' });
        },
        adError: () => {
          finish({ shown: false, reason: 'error' });
        },
      });
    } catch {
      finish({ shown: false, reason: 'error' });
    }
  });
}

export async function requestMidgameAdOnPlayAgain(options?: {
  ignoreBasicLaunch?: boolean;
}): Promise<MidgameAdResult> {
  if (BASIC_LAUNCH && !options?.ignoreBasicLaunch) {
    return { shown: false, reason: 'basic_launch_disabled' };
  }
  playAgainCount += 1;
  if (!shouldShowMidgameAdOnPlayAgain(playAgainCount)) {
    return { shown: false, reason: 'cadence_skip' };
  }
  return requestMidgameAd(options);
}

export async function requestRewardedAd(options?: {
  ignoreBasicLaunch?: boolean;
}): Promise<RewardedAdResult> {
  if (!IS_CRAZYGAMES) {
    return { rewarded: false, reason: 'sdk_unavailable' };
  }
  if (BASIC_LAUNCH && !options?.ignoreBasicLaunch) {
    return { rewarded: false, reason: 'basic_launch_disabled' };
  }
  if (adInProgress) {
    return { rewarded: false, reason: 'busy' };
  }

  if (!sdkReady) {
    await initCrazyGames();
  }

  const sdk = getSdk();
  if (!sdkReady || !sdk?.ad?.requestAd) {
    return { rewarded: false, reason: 'sdk_unavailable' };
  }

  notifyGameplayStop();

  return new Promise<RewardedAdResult>((resolve) => {
    let settled = false;
    const finish = (result: RewardedAdResult) => {
      if (settled) return;
      settled = true;
      adInProgress = false;
      emitAdMuteState();
      resolve(result);
    };

    try {
      sdk.ad?.requestAd?.('rewarded', {
        adStarted: () => {
          adInProgress = true;
          emitAdMuteState();
        },
        adFinished: () => {
          finish({ rewarded: true, reason: 'finished' });
        },
        adError: () => {
          finish({ rewarded: false, reason: 'error' });
        },
      });
    } catch {
      finish({ rewarded: false, reason: 'error' });
    }
  });
}

export function __resetCrazyGamesStateForTest(): void {
  sdkInitPromise = null;
  sdkReady = false;
  gameplayActive = false;
  adInProgress = false;
  sdkSettingsMuted = false;
  playAgainCount = 0;
  settingsListenerRegistered = false;
  audioMuteListeners.clear();
}

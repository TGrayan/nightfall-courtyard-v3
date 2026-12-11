import test from 'node:test';
import assert from 'node:assert/strict';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  __resetCrazyGamesStateForTest,
  AD_SCRAP_REWARD,
  CrazyGamesAdCallbacks,
  CrazyGamesSdkV3,
  initCrazyGames,
  IS_CRAZYGAMES,
  isCombatActiveForSdk,
  isCrazyGamesSdkReady,
  MIDGAME_AD_EVERY_N_RESTARTS,
  requestMidgameAdOnPlayAgain,
  requestRewardedAd,
  shouldShowMidgameAdOnPlayAgain,
  subscribeAdAudioMute,
  syncGameplayLifecycle,
} from './crazygames';

function setMockWindow(sdk?: CrazyGamesSdkV3): () => void {
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = sdk
    ? { CrazyGames: { SDK: sdk } }
    : {};
  return () => {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  };
}

test('Firebase configuration targets nightfall-courtyard-v3 with exact credentials', () => {
  assert.equal(firebaseConfig.projectId, 'nightfall-courtyard-v3');
  assert.equal(firebaseConfig.authDomain, 'nightfall-courtyard-v3.firebaseapp.com');
  assert.equal(
    firebaseConfig.databaseURL,
    'https://nightfall-courtyard-v3-default-rtdb.asia-southeast1.firebasedatabase.app',
  );
  assert.equal(
    firebaseConfig.storageBucket,
    'nightfall-courtyard-v3.firebasestorage.app',
  );
  assert.equal(firebaseConfig.messagingSenderId, '484075889864');
  assert.equal(firebaseConfig.appId, '1:484075889864:web:07a61a415049414f62f1fd');
  assert.equal(firebaseConfig.measurementId, 'G-YS7263RJKP');
  assert.equal('firestoreDatabaseId' in firebaseConfig, false);
});

test('CrazyGames constants and Play Again midgame ad cadence (every 2nd restart)', () => {
  assert.equal(IS_CRAZYGAMES, true);
  assert.equal(AD_SCRAP_REWARD, 200);
  assert.equal(MIDGAME_AD_EVERY_N_RESTARTS, 2);

  assert.equal(shouldShowMidgameAdOnPlayAgain(0), false);
  assert.equal(shouldShowMidgameAdOnPlayAgain(1), false);
  assert.equal(shouldShowMidgameAdOnPlayAgain(2), true);
  assert.equal(shouldShowMidgameAdOnPlayAgain(3), false);
  assert.equal(shouldShowMidgameAdOnPlayAgain(4), true);
});

test('CrazyGames SDK gracefully falls back when blocked by adblocker or missing', async () => {
  __resetCrazyGamesStateForTest();
  const restore = setMockWindow(undefined);
  try {
    const ok = await initCrazyGames();
    assert.equal(ok, false);
    assert.equal(isCrazyGamesSdkReady(), false);

    // Lifecycle calls and ad requests never throw when SDK is blocked
    syncGameplayLifecycle(true);
    syncGameplayLifecycle(false);

    const rewardRes = await requestRewardedAd();
    assert.equal(rewardRes.rewarded, false);
    assert.equal(rewardRes.reason, 'sdk_unavailable');

    const skipRes = await requestMidgameAdOnPlayAgain();
    assert.equal(skipRes.reason, 'cadence_skip');
    const secondRes = await requestMidgameAdOnPlayAgain();
    assert.equal(secondRes.shown, false);
    assert.equal(secondRes.reason, 'sdk_unavailable');
  } finally {
    restore();
    __resetCrazyGamesStateForTest();
  }
});

test('CrazyGames SDK gameplayStart/gameplayStop transitions, midgame cadence, rewarded ads, and auto-mute', async () => {
  __resetCrazyGamesStateForTest();

  let startCalls = 0;
  let stopCalls = 0;
  const requestedAds: Array<'midgame' | 'rewarded'> = [];
  let nextOutcome: 'finish' | 'error' = 'finish';

  const mockSdk: CrazyGamesSdkV3 = {
    init: async () => {},
    game: {
      gameplayStart: () => {
        startCalls += 1;
      },
      gameplayStop: () => {
        stopCalls += 1;
      },
    },
    ad: {
      requestAd: (type, callbacks?: CrazyGamesAdCallbacks) => {
        requestedAds.push(type);
        callbacks?.adStarted?.();
        if (nextOutcome === 'finish') {
          callbacks?.adFinished?.();
        } else {
          callbacks?.adError?.(new Error('ad_blocked'));
        }
      },
    },
  };

  const restore = setMockWindow(mockSdk);
  try {
    const ok = await initCrazyGames();
    assert.equal(ok, true);
    assert.equal(isCrazyGamesSdkReady(), true);

    const muteEvents: boolean[] = [];
    const unsub = subscribeAdAudioMute((muted) => muteEvents.push(muted));
    assert.deepEqual(muteEvents, [false]);

    // Combat active check covers playing, pause, perk draft, weapon draft, and gameover
    assert.equal(
      isCombatActiveForSdk({
        phase: 'playing',
        hasPerkDraft: false,
        hasWeaponDraft: false,
        upgradesOpen: false,
      }),
      true,
    );
    assert.equal(
      isCombatActiveForSdk({
        phase: 'playing',
        hasPerkDraft: true,
        hasWeaponDraft: false,
        upgradesOpen: false,
      }),
      false,
    );
    assert.equal(
      isCombatActiveForSdk({
        phase: 'paused',
        hasPerkDraft: false,
        hasWeaponDraft: false,
        upgradesOpen: false,
      }),
      false,
    );
    assert.equal(
      isCombatActiveForSdk({
        phase: 'gameover',
        hasPerkDraft: false,
        hasWeaponDraft: false,
        upgradesOpen: false,
      }),
      false,
    );

    // Deduplicated gameplayStart / gameplayStop
    syncGameplayLifecycle(true);
    syncGameplayLifecycle(true);
    assert.equal(startCalls, 1);
    assert.equal(stopCalls, 0);

    syncGameplayLifecycle(false);
    syncGameplayLifecycle(false);
    assert.equal(stopCalls, 1);

    // Play Again #1 -> skipped; Play Again #2 -> triggers midgame ad + auto-mute
    const r1 = await requestMidgameAdOnPlayAgain();
    assert.equal(r1.reason, 'cadence_skip');
    assert.equal(requestedAds.length, 0);

    const r2 = await requestMidgameAdOnPlayAgain();
    assert.equal(r2.shown, true);
    assert.equal(r2.reason, 'finished');
    assert.deepEqual(requestedAds, ['midgame']);
    assert.deepEqual(muteEvents, [false, true, false]);

    // Rewarded ad success grants reward and mutes/unmutes audio
    nextOutcome = 'finish';
    const rewOk = await requestRewardedAd();
    assert.equal(rewOk.rewarded, true);
    assert.equal(rewOk.reason, 'finished');
    assert.deepEqual(muteEvents, [false, true, false, true, false]);

    // Rewarded ad error does NOT grant reward and restores audio volume
    nextOutcome = 'error';
    const rewErr = await requestRewardedAd();
    assert.equal(rewErr.rewarded, false);
    assert.equal(rewErr.reason, 'error');
    assert.deepEqual(muteEvents, [false, true, false, true, false, true, false]);

    unsub();
  } finally {
    restore();
    __resetCrazyGamesStateForTest();
  }
});

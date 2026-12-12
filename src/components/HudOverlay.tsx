import React, { useEffect, useState } from 'react';
import {
  Crosshair,
  Pause,
  PlaneTakeoff,
  Shield,
  ShoppingBag,
  Skull,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  formatCompactWeaponAmmo,
  HUD_TOAST_DURATION_MS,
  HUD_TOAST_FADE_MS,
  HudNotification,
  HudNotificationTone,
  selectActiveHudNotification,
} from '../game/hudToast';
import { getEvolvedWeaponDisplay } from '../game/perks';
import {
  BlackMarketOfferId,
  FloatingDamage,
  GadgetId,
  HudSnapshot,
  TacticalGearId,
  TouchHudSettings,
  UpgradeId,
  WeaponId,
} from '../game/types';
import { WEAPON_ORDER, WEAPON_SPECS } from '../game/weapons';
import { ActionControls } from './ActionControls';
import { Minimap } from './Minimap';
import { UpgradeTab } from './UpgradeTab';
import { VirtualThumbstick } from './VirtualThumbstick';

interface HudOverlayProps {
  hud: HudSnapshot;
  floatingDamages: FloatingDamage[];
  upgradesOpen: boolean;
  touchHud: TouchHudSettings;
  onMoveStick: (x: number, y: number) => void;
  onAimStick: (x: number, y: number, active: boolean) => void;
  onDash: () => void;
  onReload: () => void;
  onSwitchWeapon: () => void;
  onTriggerGear: () => void;
  onTriggerGadget: () => void;
  onTriggerClassTactical: () => void;
  onTriggerUltimate: () => void;
  onBuyBlackMarketOffer: (id: BlackMarketOfferId) => void;
  onDismissBlackMarket: () => void;
  onEquipGear: (id: TacticalGearId) => void;
  onEquipGadget: (id: GadgetId) => void;
  onPrevWeapon: () => void;
  onNextWeapon: () => void;
  onSelectWeapon: (id: WeaponId) => void;
  onToggleMute: () => void;
  onToggleAutoFire?: () => void;
  onPause: () => void;
  onToggleUpgrades: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onBuyMastery: (weaponId: WeaponId) => void;
  onWaveOffExtraction: () => void;
  onSandboxSpawnEnemy: (
    kind: 'walker' | 'juggernaut' | 'elite_squad' | 'boss',
  ) => void;
  onSandboxEquipWeapon: (weaponId: WeaponId) => void;
  onSandboxTriggerEvolution: () => void;
  onSandboxChargeUltimate: () => void;
  onSandboxRefill: () => void;
  onSandboxClearEnemies: () => void;
}

const TOAST_TONE_STYLES: Record<
  HudNotificationTone,
  { border: string; text: string; bg: string }
> = {
  emerald: {
    border: 'border-emerald-400/65',
    text: 'text-emerald-200',
    bg: 'rgba(6, 24, 16, 0.86)',
  },
  amber: {
    border: 'border-amber-400/65',
    text: 'text-amber-200',
    bg: 'rgba(18, 13, 6, 0.86)',
  },
  rose: {
    border: 'border-rose-400/75',
    text: 'text-rose-200',
    bg: 'rgba(28, 8, 12, 0.88)',
  },
  cyan: {
    border: 'border-cyan-400/65',
    text: 'text-cyan-200',
    bg: 'rgba(8, 18, 28, 0.86)',
  },
};

const WeaponSilhouetteIcon: React.FC<{ weaponId: WeaponId }> = ({ weaponId }) => {
  if (weaponId === 'shotgun' || weaponId === 'flamethrower') {
    return (
      <svg viewBox="0 0 36 16" className="h-3.5 w-6 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M2 7h27v2.5H19l-2 2.5h-5l1.5-2.5H8l-2 4.5H3l1.5-4.5H2V7zm27-0.5h5v2h-5v-2z" />
      </svg>
    );
  }
  if (weaponId === 'railgun' || weaponId === 'gauss_carbine' || weaponId === 'cryo_carbine') {
    return (
      <svg viewBox="0 0 36 16" className="h-3.5 w-6 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M2 6h22v1.5h10v2H24V11h-6l-2 3.5h-3l1.5-3.5H8l-2 3.5H3L4.5 11H2V6z" />
      </svg>
    );
  }
  if (weaponId === 'pulse_katana') {
    return (
      <svg viewBox="0 0 36 16" className="h-3.5 w-6 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M3 11l6-2.5 23-5-2 3.5-20 4.5-6 2.5L3 11z" />
      </svg>
    );
  }
  if (weaponId === 'pistol' || weaponId === 'twin9') {
    return (
      <svg viewBox="0 0 28 16" className="h-3.5 w-5 shrink-0" fill="currentColor" aria-hidden="true">
        <path d="M4 5h18v3.5h-7l-2 6H9l2-6H4V5z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 16" className="h-3.5 w-6 shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M2 6.5h26v2.2h6v1.6h-6v1.2h-8l-1.5 3.5h-3l1.2-3.5H11l-1.5 3.5H6.5L8 11.5H2v-5z" />
    </svg>
  );
};

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  floatingDamages,
  upgradesOpen,
  touchHud,
  onMoveStick,
  onAimStick,
  onDash,
  onReload,
  onSwitchWeapon,
  onTriggerGear,
  onTriggerGadget,
  onTriggerClassTactical,
  onTriggerUltimate,
  onBuyBlackMarketOffer,
  onDismissBlackMarket,
  onEquipGear,
  onEquipGadget,
  onNextWeapon,
  onToggleMute,
  onToggleAutoFire,
  onPause,
  onToggleUpgrades,
  onBuyUpgrade,
  onBuyMastery,
  onWaveOffExtraction,
  onSandboxSpawnEnemy,
  onSandboxEquipWeapon,
  onSandboxTriggerEvolution,
  onSandboxChargeUltimate,
  onSandboxRefill,
  onSandboxClearEnemies,
}) => {
  const [sandboxOpen, setSandboxOpen] = useState(true);
  const [activeToast, setActiveToast] = useState<HudNotification | null>(null);
  const [toastFading, setToastFading] = useState(false);

  const selectedNotification = selectActiveHudNotification(hud);
  const selectedKey = selectedNotification?.key ?? null;

  useEffect(() => {
    if (!selectedNotification || !selectedKey) {
      setActiveToast(null);
      setToastFading(false);
      return;
    }
    setActiveToast(selectedNotification);
    setToastFading(false);
    const fadeStartMs = Math.max(200, HUD_TOAST_DURATION_MS - HUD_TOAST_FADE_MS);
    const fadeTimer = window.setTimeout(() => {
      setToastFading(true);
    }, fadeStartMs);
    const hideTimer = window.setTimeout(() => {
      setActiveToast(null);
      setToastFading(false);
    }, HUD_TOAST_DURATION_MS);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
    // Only restart 2.5s auto-fade countdown when notification key changes or phase shifts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey, hud.phase]);

  const activeWeaponState =
    hud.weapons.find((w) => w.id === hud.activeWeapon) ?? hud.weapons[0];
  const unlockedWeapons = hud.weapons.filter((w) => w.unlocked);
  const activeSpec = WEAPON_SPECS[hud.activeWeapon];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (hud.ghostHp / hud.maxHp) * 100));
  const shieldPct = Math.max(
    0,
    Math.min(100, (hud.overshield / Math.max(1, hud.maxOvershield)) * 100),
  );
  const lowHp = hpPct <= 30;
  const bossPct = hud.activeBoss
    ? Math.max(0, Math.min(100, (hud.activeBoss.hp / hud.activeBoss.maxHp) * 100))
    : 0;
  const capturingGenerator = hud.generators.find((g) => g.playerInside && !g.powered);
  const bloodAlpha = Math.max(0, Math.min(1, hud.bloodSplatter));
  const seedShift = (hud.bloodSeed % 5) * 14;

  const { name: weaponDisplayName, isEvolved: isWeaponEvolved } =
    getEvolvedWeaponDisplay(hud.activeWeapon, activeSpec.name, hud.evolvedWeapons);
  const compactWeaponText = formatCompactWeaponAmmo(
    weaponDisplayName,
    activeWeaponState.mag,
    activeWeaponState.reserve,
    {
      infiniteReserve: activeSpec.infiniteReserve,
      isReloading: hud.isReloading,
      minigunRemaining: hud.minigunRemaining,
    },
  );
  const toastStyle = activeToast ? TOAST_TONE_STYLES[activeToast.tone] : null;
  const dashMaxCharges = Math.max(1, hud.dashMaxCharges || 2);
  const dashCharges = Math.max(0, Math.min(dashMaxCharges, hud.dashCharges ?? 1));
  const reloadCircumference = 2 * Math.PI * 22;
  const reloadDashOffset =
    reloadCircumference * (1 - Math.max(0, Math.min(1, hud.reloadProgress)));

  const comboTierBorder =
    hud.comboCount >= 20
      ? 'border-cyan-400/80 text-cyan-200'
      : hud.comboCount >= 10
        ? 'border-rose-400/80 text-rose-200'
        : 'border-amber-400/70 text-amber-300';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between px-2.5 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 sm:p-5">
      {/* Dynamic Screen Blood Splatter on Player Damage */}
      {bloodAlpha > 0.02 && (
        <div
          aria-hidden="true"
          data-testid="screen-blood-splatter"
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-150"
          style={{
            opacity: bloodAlpha,
            boxShadow: `inset 0 0 110px rgba(185, 28, 28, ${0.55 * bloodAlpha})`,
          }}
        >
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="h-full w-full"
          >
            <g fill="rgba(168, 16, 24, 0.72)">
              <circle cx={90 + seedShift} cy={140} r={24} />
              <circle cx={125 + seedShift} cy={175} r={11} />
              <ellipse cx={68} cy={220 + seedShift} rx={12} ry={28} />
              <circle cx={910 - seedShift} cy={160} r={28} />
              <circle cx={872 - seedShift} cy={198} r={13} />
              <ellipse cx={938} cy={250 + seedShift} rx={10} ry={34} />
              <circle cx={140 + seedShift} cy={860} r={26} />
              <circle cx={180 + seedShift} cy={835} r={10} />
              <ellipse cx={82} cy={790 - seedShift} rx={11} ry={30} />
              <circle cx={885 - seedShift} cy={855} r={25} />
              <circle cx={845 - seedShift} cy={820} r={12} />
              <ellipse cx={930} cy={780 - seedShift} rx={13} ry={32} />
              <circle cx={490 + seedShift} cy={44} r={18} />
              <circle cx={520 - seedShift} cy={958} r={20} />
            </g>
          </svg>
        </div>
      )}

      {/* Low HP peripheral crimson edge vignette */}
      {lowHp && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            boxShadow: 'inset 0 0 90px rgba(220, 38, 38, 0.55)',
          }}
        />
      )}

      {/* Radial Reload Ring right around the player/crosshair */}
      {hud.isReloading && hud.phase === 'playing' && !upgradesOpen && (
        <div
          aria-hidden="true"
          data-testid="radial-reload-ring"
          className="pointer-events-none fixed z-15 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `clamp(64px, ${Math.round(hud.playerScreenX)}px, calc(100vw - 64px))`,
            top: `clamp(64px, ${Math.round(hud.playerScreenY - 12)}px, calc(100dvh - 64px))`,
          }}
        >
          <svg viewBox="0 0 56 56" className="h-14 w-14">
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="rgba(8, 12, 20, 0.55)"
              stroke="rgba(148, 163, 184, 0.3)"
              strokeWidth="4"
            />
            <circle
              cx="28"
              cy="28"
              r="22"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={reloadCircumference}
              strokeDashoffset={reloadDashOffset}
              transform="rotate(-90 28 28)"
            />
            <text
              x="28"
              y="31"
              textAnchor="middle"
              className="font-mono-tabular fill-amber-200 text-[9px] font-extrabold"
            >
              {Math.round(hud.reloadProgress * 100)}%
            </text>
          </svg>
        </div>
      )}

      {/* Directional Screen-Edge Arrows pointing to off-screen Bosses, Supply Drops, & Zombies */}
      {hud.phase === 'playing' &&
        !upgradesOpen &&
        hud.offscreenIndicators.length > 0 && (
          <div
            aria-hidden="true"
            data-testid="offscreen-indicators-layer"
            className="pointer-events-none fixed inset-0 z-15 overflow-hidden"
          >
            {hud.offscreenIndicators.map((ind) => {
              const color =
                ind.kind === 'boss'
                  ? '#f43f5e'
                  : ind.kind === 'supply'
                    ? '#fbbf24'
                    : '#ef4444';
              const sizeClass =
                ind.kind === 'boss'
                  ? 'h-6 w-6'
                  : ind.kind === 'supply'
                    ? 'h-5 w-5'
                    : 'h-4 w-4';
              return (
                <div
                  key={ind.id}
                  data-testid={`offscreen-arrow-${ind.kind}`}
                  className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
                  style={{
                    left: `${ind.xPct}%`,
                    top: `${ind.yPct}%`,
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    className={sizeClass}
                    style={{
                      transform: `rotate(${ind.angleDeg}deg)`,
                      color,
                    }}
                    fill="currentColor"
                  >
                    <path d="M21 12L5 4l3.5 8L5 20l16-8z" />
                  </svg>
                  {(ind.kind === 'boss' || ind.kind === 'supply') && (
                    <span
                      className="font-mono-tabular mt-0.5 rounded bg-slate-950/85 px-1 text-[8px] font-extrabold uppercase"
                      style={{ color }}
                    >
                      {ind.kind === 'boss' ? `BOSS ${ind.distance}m` : `DROP ${ind.distance}m`}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}

      {/* Floating Damage Numbers Layer (White Normal, Yellow Crit, Cyan Cryo/Shield, Orange Burn) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      >
        {floatingDamages.map((d) => {
          const opacity = Math.max(0, 1 - d.age / d.duration);
          const kind =
            d.kind ??
            (d.isWeakpoint ? 'weakpoint' : d.isCrit ? 'crit' : 'normal');
          const customColor = d.blockedByArmor
            ? undefined
            : kind === 'crit'
              ? '#FACC15'
              : kind === 'burn'
                ? '#FB923C'
                : kind === 'cryo' || kind === 'shield' || kind === 'execute'
                  ? '#22D3EE'
                  : undefined;
          return (
            <div
              key={d.id}
              className={`font-mono-tabular hud-text-shadow absolute -translate-x-1/2 -translate-y-1/2 font-bold ${
                d.blockedByArmor
                  ? 'text-xs text-sky-300'
                  : kind === 'weakpoint'
                    ? 'text-lg font-extrabold text-rose-500'
                    : kind === 'crit' || kind === 'execute'
                      ? 'text-base font-extrabold'
                      : kind === 'cryo' || kind === 'shield' || kind === 'burn'
                        ? 'text-sm font-extrabold'
                        : 'text-sm text-white'
              }`}
              style={{
                left: d.x,
                top: d.y,
                opacity,
                color: customColor,
              }}
            >
              {d.label ? `${d.label} ` : ''}
              {d.amount > 0 ? d.amount : ''}
            </div>
          );
        })}
      </div>

      {/* Top HUD Row */}
      <div className="pointer-events-none relative z-30 flex items-start justify-between gap-1.5 sm:gap-3">
        {/* Top-Left Column: Dark-Glass Vitals, Dash Charge Pips, Wave, Score, Scrap + Upgrades + Combo */}
        <div className="pointer-events-none flex min-w-0 flex-col items-start">
          <div
            className="pointer-events-none flex w-[144px] flex-col gap-1 rounded-xl border border-slate-700/80 px-2 py-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)] sm:w-auto sm:min-w-[248px] sm:px-3 sm:py-2"
            style={{ backgroundColor: 'rgba(8, 12, 20, 0.86)' }}
          >
            <div className="flex items-center justify-between gap-1.5 sm:gap-3">
              <div className="flex items-baseline gap-1">
                <span className="text-[9px] font-bold tracking-wider text-slate-400 uppercase sm:text-[10px]">
                  HP
                </span>
                <span
                  className={`font-mono-tabular text-xs font-extrabold sm:text-sm ${
                    lowHp ? 'text-red-400' : 'text-emerald-400'
                  }`}
                >
                  {hud.hp}
                </span>
                <span className="font-mono-tabular hidden text-[10px] text-slate-500 sm:inline">
                  /{hud.maxHp}
                </span>
                {hud.overshield > 0 && (
                  <span
                    data-testid="hud-overshield-value"
                    className="font-mono-tabular text-[10px] font-extrabold text-cyan-300 sm:text-xs"
                  >
                    +{hud.overshield}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-slate-300 sm:gap-1.5 sm:text-xs">
                <span className="font-display text-xs font-extrabold tracking-wide text-amber-400 sm:text-sm">
                  W{hud.wave}
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="font-mono-tabular whitespace-nowrap text-slate-300">
                  {hud.zombiesRemaining} left
                </span>
              </div>
            </div>

            {/* Health bar with delayed ghost damage bar */}
            <div className="relative h-2 w-full overflow-hidden rounded-sm bg-slate-900 sm:w-56">
              <div
                className="absolute inset-y-0 left-0 bg-red-500/75"
                style={{ width: `${ghostPct}%` }}
              />
              <div
                className={`absolute inset-y-0 left-0 transition-[width] duration-100 ${
                  lowHp ? 'bg-red-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>

            {/* Cyan Overshield Barrier Bar */}
            {hud.overshield > 0 && (
              <div
                data-testid="hud-overshield-bar"
                className="relative h-1.5 w-full overflow-hidden rounded-sm bg-slate-900 sm:w-56"
              >
                <div
                  className="absolute inset-y-0 left-0 bg-cyan-400 transition-[width] duration-100"
                  style={{ width: `${shieldPct}%` }}
                />
              </div>
            )}

            {/* Dash Charge Pips */}
            <div
              data-testid="dash-charge-pips"
              className="flex items-center gap-1.5 pt-0.5"
            >
              <span className="flex items-center gap-0.5 text-[9px] font-extrabold tracking-wider text-cyan-300 uppercase">
                <Zap className="h-2.5 w-2.5" />
                <span>Dash</span>
              </span>
              <div className="flex flex-1 gap-1">
                {Array.from({ length: dashMaxCharges }, (_, idx) => {
                  const filled = idx < dashCharges;
                  const recharging = idx === dashCharges;
                  const pct = filled
                    ? 100
                    : recharging
                      ? Math.round(hud.dashCooldownProgress * 100)
                      : 0;
                  return (
                    <div
                      key={idx}
                      className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900"
                    >
                      <div
                        className={`h-full transition-[width] duration-75 ${
                          filled ? 'bg-cyan-400' : 'bg-cyan-500/45'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-1 text-[10px] sm:gap-2.5 sm:text-[11px]">
              <div className="flex items-baseline gap-1">
                <span className="hidden text-[9px] font-semibold tracking-wider text-slate-400 uppercase sm:inline">
                  Score
                </span>
                <span className="font-mono-tabular font-bold text-white">
                  {hud.score}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-[9px] font-semibold tracking-wider text-slate-500 uppercase">
                  Best
                </span>
                <span className="font-mono-tabular font-semibold text-amber-300">
                  {hud.highScore}
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-[9px] font-semibold tracking-wider text-cyan-400 uppercase">
                  Scrap
                </span>
                <span
                  data-testid="in-run-scrap"
                  className="font-mono-tabular font-bold text-cyan-200"
                >
                  {hud.inRunScrap}
                </span>
              </div>
            </div>

            {/* Tiny 1-line Next Rival readout directly beneath Score/Best row */}
            {hud.nextRival && !hud.sandboxMode && (
              <div
                data-testid="next-rival-bar"
                className="font-mono-tabular truncate border-t border-slate-800/75 pt-0.5 text-[9px] font-bold tracking-wide text-slate-300 uppercase sm:text-[10px]"
              >
                RIVAL{' '}
                <span className="text-amber-300">
                  #{hud.nextRival.rank}{' '}
                  {hud.nextRival.clanTag ? `[${hud.nextRival.clanTag}] ` : ''}
                  {hud.nextRival.callsign}
                </span>{' '}
                •{' '}
                <span className="text-cyan-300">
                  {hud.nextRival.scoreToOvertake.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <UpgradeTab
            open={upgradesOpen}
            upgradePoints={hud.upgradePoints}
            killsTowardNextUp={hud.killsTowardNextUp}
            killsPerUp={hud.killsPerUp}
            upgradeLevels={hud.upgradeLevels}
            weaponMastery={hud.weaponMastery}
            activeWeapon={hud.activeWeapon}
            equippedGear={hud.equippedGear}
            equippedGadget={hud.equippedGadget}
            equippedDrone={hud.equippedDrone}
            ownedPerks={hud.ownedPerks}
            ownedCursedPerks={hud.ownedCursedPerks}
            evolvedWeapons={hud.evolvedWeapons}
            activeSynergies={hud.activeSynergies}
            hasClassTactical={hud.hasClassTactical}
            onToggle={onToggleUpgrades}
            onBuyUpgrade={onBuyUpgrade}
            onBuyMastery={onBuyMastery}
            onEquipGear={onEquipGear}
            onEquipGadget={onEquipGadget}
          />

          {/* Escalating Kill-Streak Combo Meter with Multiplier Pop */}
          {hud.comboCount >= 2 && !upgradesOpen && (
            <div
              key={hud.comboCount}
              data-testid="combo-badge"
              className={`pointer-events-none mt-1.5 inline-flex items-center gap-2 rounded-xl border px-3 py-1 text-[10px] font-extrabold tracking-wider uppercase shadow-lg sm:text-xs ${comboTierBorder}`}
              style={{ backgroundColor: 'rgba(10, 14, 24, 0.88)' }}
            >
              <span className="font-mono-tabular">
                {hud.comboCount} STREAK · x{hud.comboMultiplier.toFixed(1)}
              </span>
              <span className="h-1.5 w-9 overflow-hidden rounded-full bg-slate-900">
                <span
                  className="block h-full bg-amber-400 transition-[width] duration-75"
                  style={{ width: `${Math.round(hud.comboTimerRatio * 100)}%` }}
                />
              </span>
            </div>
          )}

          {/* Collapsible Sandbox Command Panel */}
          {hud.sandboxMode && !upgradesOpen && (
            <div
              data-testid="sandbox-panel"
              className="pointer-events-auto mt-1.5 w-[210px] rounded-xl border border-slate-700/80 p-2 sm:w-[258px]"
              style={{ backgroundColor: 'rgba(9, 13, 22, 0.92)' }}
            >
              <button
                type="button"
                tabIndex={-1}
                data-testid="sandbox-toggle-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setSandboxOpen((prev) => !prev);
                }}
                className="flex w-full cursor-pointer items-center justify-between text-[10px] font-extrabold tracking-wider text-amber-300 uppercase"
              >
                <span className="flex items-center gap-1">
                  <SlidersHorizontal className="h-3 w-3" />
                  <span>Sandbox Deck</span>
                </span>
                <span className="text-slate-400">
                  {sandboxOpen ? 'Hide' : 'Show'}
                </span>
              </button>

              {sandboxOpen && (
                <div className="mt-2 flex flex-col gap-1.5">
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="sandbox-spawn-walker"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSandboxSpawnEnemy('walker');
                      }}
                      className="cursor-pointer rounded border border-slate-700 bg-slate-900 px-1.5 py-1 text-[9px] font-bold text-slate-200 uppercase hover:border-amber-400"
                    >
                      + Walker
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="sandbox-spawn-juggernaut"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSandboxSpawnEnemy('juggernaut');
                      }}
                      className="cursor-pointer rounded border border-amber-500/50 bg-amber-950/35 px-1.5 py-1 text-[9px] font-bold text-amber-200 uppercase hover:border-amber-400"
                    >
                      + Juggernaut
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="sandbox-spawn-elite"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSandboxSpawnEnemy('elite_squad');
                      }}
                      className="cursor-pointer rounded border border-purple-500/50 bg-purple-950/35 px-1.5 py-1 text-[9px] font-bold text-purple-200 uppercase hover:border-purple-400"
                    >
                      + Elite Squad
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="sandbox-spawn-boss"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSandboxSpawnEnemy('boss');
                      }}
                      className="cursor-pointer rounded border border-rose-500/50 bg-rose-950/35 px-1.5 py-1 text-[9px] font-bold text-rose-200 uppercase hover:border-rose-400"
                    >
                      + Iron Warden
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <label
                      htmlFor="sandbox-weapon-select"
                      className="text-[9px] font-bold text-slate-400 uppercase"
                    >
                      Arm
                    </label>
                    <select
                      id="sandbox-weapon-select"
                      data-testid="sandbox-weapon-select"
                      value={hud.activeWeapon}
                      onChange={(e) => {
                        onSandboxEquipWeapon(e.target.value as WeaponId);
                        e.currentTarget.blur();
                      }}
                      className="font-mono-tabular h-6 flex-1 rounded border border-slate-700 bg-slate-950 px-1 text-[10px] font-bold text-amber-300 uppercase focus:border-amber-400 focus:outline-none"
                    >
                      {WEAPON_ORDER.map((wId) => (
                        <option key={wId} value={wId}>
                          {WEAPON_SPECS[wId].shortCode} · {WEAPON_SPECS[wId].name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="sandbox-evolve-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSandboxTriggerEvolution();
                      }}
                      className="cursor-pointer rounded border border-amber-400/60 bg-amber-500/20 px-1 py-1 text-[9px] font-extrabold text-amber-200 uppercase hover:bg-amber-500/35"
                    >
                      All Evo
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="sandbox-ult-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSandboxChargeUltimate();
                      }}
                      className="cursor-pointer rounded border border-purple-400/60 bg-purple-500/20 px-1 py-1 text-[9px] font-extrabold text-purple-200 uppercase hover:bg-purple-500/35"
                    >
                      Max Ult
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="sandbox-refill-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSandboxRefill();
                      }}
                      className="cursor-pointer rounded border border-emerald-400/60 bg-emerald-500/20 px-1 py-1 text-[9px] font-extrabold text-emerald-200 uppercase hover:bg-emerald-500/35"
                    >
                      Refill
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="sandbox-clear-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSandboxClearEnemies();
                      }}
                      className="cursor-pointer rounded border border-slate-600 bg-slate-800 px-1 py-1 text-[9px] font-extrabold text-slate-200 uppercase hover:bg-slate-700"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right: Dark-Glass Weapon Icon + Ammo Readout + Mute & Pause (+ Mobile Auto-Fire Toggle below) */}
        <div className="pointer-events-none flex shrink-0 flex-col items-end gap-1">
          <div className="flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="compact-weapon-readout"
              aria-label={`Active weapon ${weaponDisplayName}${unlockedWeapons.length > 1 ? ', tap to swap' : ''}`}
              onClick={(e) => {
                if (unlockedWeapons.length > 1) {
                  onNextWeapon();
                }
                e.currentTarget.blur();
              }}
              className={`pointer-events-auto flex h-8 max-w-[136px] items-center gap-1 truncate rounded-xl border border-slate-700/80 px-2 text-[10px] font-extrabold tracking-wide whitespace-nowrap uppercase shadow-[0_6px_20px_rgba(0,0,0,0.4)] sm:h-10 sm:max-w-[250px] sm:gap-1.5 sm:px-3 sm:text-xs ${
                unlockedWeapons.length > 1
                  ? 'cursor-pointer hover:border-amber-400/75'
                  : 'cursor-default'
              } ${
                hud.rapidFireRemaining > 0
                  ? 'text-red-300'
                  : isWeaponEvolved
                    ? 'text-amber-300'
                    : 'text-slate-100'
              }`}
              style={{ backgroundColor: 'rgba(8, 12, 20, 0.86)' }}
            >
              <WeaponSilhouetteIcon weaponId={hud.activeWeapon} />
              <span className="font-mono-tabular truncate">
                {compactWeaponText.split(' • ')[0]}
              </span>
              <span className="font-mono-tabular shrink-0 text-amber-300">
                • {compactWeaponText.split(' • ')[1] ?? ''}
              </span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
              onClick={(e) => {
                onToggleMute();
                e.currentTarget.blur();
              }}
              className="pointer-events-auto flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-700/80 text-slate-200 hover:border-slate-500 sm:h-10 sm:w-10"
              style={{ backgroundColor: 'rgba(8, 12, 20, 0.86)' }}
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause Game"
              onClick={(e) => {
                onPause();
                e.currentTarget.blur();
              }}
              className="pointer-events-auto flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-700/80 text-slate-200 hover:border-slate-500 sm:h-10 sm:w-10"
              style={{ backgroundColor: 'rgba(8, 12, 20, 0.86)' }}
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {onToggleAutoFire && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-autofire-toggle"
                aria-label={hud.autoFire ? 'Disable Auto-Fire' : 'Enable Auto-Fire'}
                onClick={(e) => {
                  onToggleAutoFire();
                  e.currentTarget.blur();
                }}
                className={`pointer-events-auto flex h-6 cursor-pointer items-center gap-1 rounded-lg border px-2 text-[9px] font-extrabold tracking-wider uppercase sm:hidden ${
                  hud.autoFire
                    ? 'border-amber-400/80 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700/80 bg-[#080c14]/90 text-slate-300'
                }`}
              >
                <Crosshair className="h-3 w-3" />
                <span>{hud.autoFire ? 'Auto-Fire ON' : 'Auto-Fire OFF'}</span>
              </button>
            )}

            {hud.showFps && (
              <span
                data-testid="fps-counter"
                className="font-mono-tabular hud-text-shadow pointer-events-none text-[9px] font-bold tracking-wider text-amber-300/90 uppercase"
              >
                {hud.fps} FPS
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Slim Top-Center Strip: Boss Health Bar (with Phase Markers), Siege Core, & Auto-Fading Toast */}
      <div className="pointer-events-none relative z-20 mt-1.5 mb-auto flex w-[min(390px,92vw)] flex-col items-center gap-1.5 self-center">
        {hud.activeBoss && !upgradesOpen && (
          <div
            data-testid="boss-health-bar"
            className="pointer-events-none relative flex h-7 max-h-7 w-full items-center justify-between gap-2 overflow-hidden rounded-lg border border-rose-500/75 px-3 shadow-[0_0_24px_rgba(244,63,94,0.28)]"
            style={{ backgroundColor: 'rgba(16, 10, 18, 0.9)' }}
          >
            <div
              className={`absolute inset-y-0 left-0 opacity-50 transition-[width] duration-100 ${
                hud.activeBoss.shielded
                  ? 'bg-cyan-400'
                  : hud.activeBoss.phase >= 2 || hud.activeBoss.phase2
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
              }`}
              style={{ width: `${bossPct}%` }}
            />
            {/* Explicit Phase Marker Notches at 33% and 66% */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[33.3%] z-10 w-[2px] bg-slate-950/85"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-[66.6%] z-10 w-[2px] bg-slate-950/85"
            />
            <div className="relative z-10 flex min-w-0 items-center gap-1.5">
              <Skull className="h-3.5 w-3.5 shrink-0 text-rose-300" />
              <span className="font-display truncate text-[10px] font-extrabold tracking-wider text-rose-100 uppercase sm:text-xs">
                {hud.activeBoss.name}
              </span>
              <span className="font-mono-tabular shrink-0 rounded bg-slate-950/75 px-1 text-[9px] font-extrabold text-amber-300 uppercase">
                {hud.activeBoss.shielded
                  ? `SHIELD ${hud.activeBoss.pylonsRemaining}P`
                  : `P${hud.activeBoss.phase}`}
              </span>
            </div>
            <span className="font-mono-tabular relative z-10 shrink-0 text-[10px] font-bold text-rose-100">
              {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
            </span>
          </div>
        )}

        {hud.reactorCore && !upgradesOpen && (
          <div
            data-testid="siege-core-bar"
            className="pointer-events-none relative flex h-6 max-h-6 w-full items-center justify-between gap-2 overflow-hidden rounded-lg border border-cyan-400/70 px-2.5"
            style={{ backgroundColor: 'rgba(8, 18, 28, 0.86)' }}
          >
            <div
              className={`absolute inset-y-0 left-0 opacity-40 transition-[width] duration-100 ${
                hud.reactorCore.hp / Math.max(1, hud.reactorCore.maxHp) <= 0.3
                  ? 'bg-rose-500'
                  : 'bg-cyan-400'
              }`}
              style={{
                width: `${Math.max(
                  0,
                  Math.min(
                    100,
                    (hud.reactorCore.hp / Math.max(1, hud.reactorCore.maxHp)) * 100,
                  ),
                )}%`,
              }}
            />
            <span className="relative z-10 flex items-center gap-1 text-[10px] font-extrabold tracking-wider text-cyan-200 uppercase">
              <Shield className="h-3 w-3 text-cyan-300" />
              <span>Power Core</span>
            </span>
            <span className="font-mono-tabular relative z-10 text-[10px] font-bold text-cyan-100">
              {hud.reactorCore.hp}/{hud.reactorCore.maxHp}
            </span>
          </div>
        )}

        {/* Single Sleek 1-Line Auto-Fading Notification Banner (2.5s) */}
        {activeToast && toastStyle && !upgradesOpen && (
          <div
            data-testid="hud-top-toast"
            className={`font-mono-tabular pointer-events-none max-w-full truncate rounded-full border px-3 py-0.5 text-center text-[10px] font-extrabold tracking-wider whitespace-nowrap uppercase transition-opacity duration-300 sm:text-xs ${toastStyle.border} ${toastStyle.text} ${
              toastFading ? 'opacity-0' : 'opacity-100'
            }`}
            style={{ backgroundColor: toastStyle.bg }}
          >
            {activeToast.text}
          </div>
        )}

        {/* Slim Contextual Zone Prompts */}
        {hud.activePadPrompt && !upgradesOpen && (
          <div
            data-testid="tactical-pad-prompt"
            className="pointer-events-none relative flex h-6 max-h-6 w-56 items-center justify-between gap-2 overflow-hidden rounded-lg border border-amber-400/70 px-2.5 text-[9px] font-extrabold uppercase"
            style={{ backgroundColor: 'rgba(12, 16, 26, 0.86)' }}
          >
            {hud.activePadPrompt.activeRemaining <= 0 && (
              <div
                className={`absolute inset-y-0 left-0 opacity-35 transition-[width] duration-100 ${
                  hud.activePadPrompt.affordable ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{ width: `${Math.round(hud.activePadPrompt.progress * 100)}%` }}
              />
            )}
            <span className="relative z-10 truncate text-amber-300">
              {hud.activePadPrompt.label}
            </span>
            <span
              className={`font-mono-tabular relative z-10 shrink-0 ${
                hud.activePadPrompt.activeRemaining > 0
                  ? 'text-emerald-300'
                  : hud.activePadPrompt.affordable
                    ? 'text-cyan-300'
                    : 'text-rose-400'
              }`}
            >
              {hud.activePadPrompt.activeRemaining > 0
                ? `${hud.activePadPrompt.activeRemaining.toFixed(0)}s`
                : `${hud.activePadPrompt.cost} SCRAP`}
            </span>
          </div>
        )}

        {capturingGenerator && !upgradesOpen && (
          <div
            data-testid="generator-capture-bar"
            className="pointer-events-none relative flex h-6 max-h-6 w-56 items-center justify-between gap-2 overflow-hidden rounded-lg border border-cyan-400/70 px-2.5 text-[9px] font-extrabold text-cyan-200 uppercase"
            style={{ backgroundColor: 'rgba(9, 16, 28, 0.86)' }}
          >
            <div
              className="absolute inset-y-0 left-0 bg-cyan-400/35 transition-[width] duration-100"
              style={{ width: `${Math.round(capturingGenerator.progress * 100)}%` }}
            />
            <span className="relative z-10 truncate">Powering Floodlight</span>
            <span className="font-mono-tabular relative z-10">
              {Math.round(capturingGenerator.progress * 100)}%
            </span>
          </div>
        )}

        {hud.extractionState && hud.extractionState.active && !upgradesOpen && (
          <div
            data-testid="extraction-banner"
            className="pointer-events-auto flex w-full items-center justify-between gap-2 rounded-xl border border-emerald-400/80 px-2.5 py-1.5"
            style={{ backgroundColor: 'rgba(8, 24, 18, 0.9)' }}
          >
            <div className="flex min-w-0 items-center gap-1.5 text-[10px] font-extrabold tracking-wider text-emerald-300 uppercase">
              <PlaneTakeoff className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="truncate">
                Exfil {hud.extractionState.holdProgress.toFixed(0)}/
                {hud.extractionState.holdSecRequired}s ({hud.extractionState.multiplier}x)
              </span>
            </div>
            <button
              type="button"
              tabIndex={-1}
              data-testid="wave-off-extraction"
              onClick={(e) => {
                e.currentTarget.blur();
                onWaveOffExtraction();
              }}
              className="shrink-0 cursor-pointer rounded border border-amber-400/75 bg-amber-500/20 px-2 py-0.5 text-[9px] font-extrabold tracking-wider text-amber-200 uppercase hover:bg-amber-500 hover:text-slate-950"
            >
              Wave Off [X]
            </button>
          </div>
        )}

        {hud.blackMarketActive && !upgradesOpen && (
          <div
            data-testid="black-market-panel"
            className="pointer-events-auto w-full rounded-xl border border-amber-400/85 p-2.5 shadow-[0_0_28px_rgba(245,158,11,0.28)]"
            style={{ backgroundColor: 'rgba(11, 14, 24, 0.96)' }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-amber-300 uppercase">
                <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
                <span>Black Market Drone</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular text-[10px] font-bold text-cyan-300">
                  {hud.inRunScrap} SCRAP
                </span>
                <span className="font-mono-tabular rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                  {Math.ceil(hud.blackMarketRemaining)}s
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="black-market-dismiss"
                  aria-label="Dismiss Black Market Drone"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onDismissBlackMarket();
                  }}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-400 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-col gap-1.5">
              {hud.blackMarketOffers.map((offer, idx) => {
                const affordable = !offer.purchased && hud.inRunScrap >= offer.cost;
                return (
                  <div
                    key={offer.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/85 px-2 py-1.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-tabular text-[10px] font-extrabold text-slate-400">
                          [{idx + 1}]
                        </span>
                        <span
                          className="truncate text-[11px] font-extrabold tracking-wide uppercase"
                          style={{ color: offer.accentHex }}
                        >
                          {offer.name}
                        </span>
                      </div>
                      <div className="truncate text-[10px] text-slate-300">
                        {offer.description}
                      </div>
                    </div>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid={`black-market-offer-${offer.id}`}
                      disabled={!affordable}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        if (affordable) {
                          onBuyBlackMarketOffer(offer.id);
                        }
                      }}
                      className={`font-mono-tabular min-h-[32px] shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-extrabold tracking-wider uppercase ${
                        offer.purchased
                          ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : affordable
                            ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                            : 'cursor-not-allowed border border-slate-800 bg-slate-900 text-slate-500'
                      }`}
                    >
                      {offer.purchased ? 'Bought' : `${offer.cost} Scrap`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Frictionless Wave 1-2 Auto-Fading In-World Control Hints (Desktop) */}
      {hud.phase === 'playing' &&
        !upgradesOpen &&
        hud.onboardingHints.length > 0 && (
          <div
            data-testid="onboarding-hints-bar"
            className="pointer-events-none hidden flex-wrap items-center justify-center gap-1.5 self-center pb-2 sm:flex"
          >
            {hud.onboardingHints.map((hint) => (
              <div
                key={hint.id}
                data-testid={`onboarding-hint-${hint.id}`}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-bold tracking-wider uppercase transition-all duration-500 ${
                  hint.completed
                    ? 'scale-95 border-emerald-400/50 bg-emerald-950/60 text-emerald-300 opacity-30'
                    : 'border-slate-700/85 bg-[#080c14]/88 text-slate-200 opacity-100'
                }`}
              >
                <span className="font-mono-tabular rounded border border-amber-400/60 bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-300">
                  {hint.keyLabel}
                </span>
                <span>{hint.actionLabel}</span>
              </div>
            ))}
          </div>
        )}

      {/* Bottom Touch Controls Row + Centered Tactical Mini Map */}
      <div className="pointer-events-none relative z-20 flex items-end justify-between pb-1">
        <VirtualThumbstick
          side="left"
          label="Move Joystick"
          accentColor="#38bdf8"
          testId="move-stick"
          scale={touchHud.joystickScale}
          opacity={touchHud.buttonOpacity}
          onChange={(x, y) => onMoveStick(x, y)}
        />

        <Minimap minimap={hud.minimap} arena={hud.arena} />

        <div className="pointer-events-none flex flex-col items-end gap-3">
          <ActionControls
            activeWeapon={hud.activeWeapon}
            weapons={hud.weapons}
            upgradeLevels={hud.upgradeLevels}
            dashCooldownProgress={hud.dashCooldownProgress}
            equippedGear={hud.equippedGear}
            gearCooldownProgress={hud.gearCooldownProgress}
            gearCooldownRemaining={hud.gearCooldownRemaining}
            equippedGadget={hud.equippedGadget}
            gadgetCooldownProgress={hud.gadgetCooldownProgress}
            gadgetCooldownRemaining={hud.gadgetCooldownRemaining}
            gadgetCharges={hud.gadgetCharges}
            gadgetMaxCharges={hud.gadgetMaxCharges}
            selectedClass={hud.selectedClass}
            hasClassTactical={hud.hasClassTactical}
            classTacticalName={hud.classTacticalName}
            classTacticalCooldownProgress={hud.classTacticalCooldownProgress}
            classTacticalCooldownRemaining={hud.classTacticalCooldownRemaining}
            classTacticalActiveRemaining={hud.classTacticalActiveRemaining}
            ultimateCharge={hud.ultimateCharge}
            ultimateActiveRemaining={hud.ultimateActiveRemaining}
            ultimateName={hud.ultimateName}
            isReloading={hud.isReloading}
            reloadProgress={hud.reloadProgress}
            touchHud={touchHud}
            onDash={onDash}
            onReload={onReload}
            onSwitchWeapon={onSwitchWeapon}
            onTriggerGear={onTriggerGear}
            onTriggerGadget={onTriggerGadget}
            onTriggerClassTactical={onTriggerClassTactical}
            onTriggerUltimate={onTriggerUltimate}
          />
          <VirtualThumbstick
            side="right"
            label="Aim and Fire Joystick"
            accentColor="#ef4444"
            testId="aim-stick"
            scale={touchHud.joystickScale}
            opacity={touchHud.buttonOpacity}
            onChange={onAimStick}
          />
        </div>
      </div>
    </div>
  );
};

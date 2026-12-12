import React from 'react';
import { RefreshCw, Skull, Sparkles, Zap } from 'lucide-react';
import {
  CURSED_PERK_SPECS,
  PERK_RARITY_STYLES,
  PERK_SPECS,
  PerkSpec,
  SCRAP_REROLL_COST,
} from '../game/perks';
import { CursedPerkId, PerkId } from '../game/types';

interface PerkDraftModalProps {
  wave: number;
  choices: PerkId[] | null;
  cursedChoice: CursedPerkId | null;
  ownedCount: number;
  inRunScrap?: number;
  perkRerollsRemaining?: number;
  onRerollPerks?: () => void;
  onSelectPerk: (perkId: PerkId) => void;
  onSelectCursedPerk: (cursedId: CursedPerkId) => void;
}

const PerkSvgIcon: React.FC<{ iconKey: PerkSpec['iconKey']; color: string }> = ({
  iconKey,
  color,
}) => {
  const stroke = color;
  switch (iconKey) {
    case 'cryo':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M16 3v26M3 16h26M6.8 6.8l18.4 18.4M25.2 6.8L6.8 25.2" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="16" cy="16" r="4" fill={stroke} fillOpacity="0.25" stroke={stroke} strokeWidth="2" />
        </svg>
      );
    case 'lightning':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M18 3L7 18h8l-2 11 12-16h-8l1-10z" fill={stroke} fillOpacity="0.24" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'uv':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="6" fill={stroke} fillOpacity="0.25" stroke={stroke} strokeWidth="2.2" />
          <path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'vampire':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M16 4c-5 7-9 11.4-9 16a9 9 0 1 0 18 0c0-4.6-4-9-9-16z" fill={stroke} fillOpacity="0.25" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M16 14v8M12 18h8" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'turret':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <rect x="7" y="10" width="14" height="9" rx="2" fill={stroke} fillOpacity="0.22" stroke={stroke} strokeWidth="2.2" />
          <path d="M21 13h7M21 16h7M11 19l-4 9M17 19l4 9M14 19v9" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'fire':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M17 3c1.5 5-3 7.5-3 11.5 0 2 1.4 3.5 3.2 3.5 2.4 0 3.8-2 3.8-4.5 3.2 2.4 5 5.6 5 9.2A10 10 0 1 1 6 22.2C6 16.5 11.5 11.8 17 3z" fill={stroke} fillOpacity="0.25" stroke={stroke} strokeWidth="2.1" strokeLinejoin="round" />
        </svg>
      );
    case 'pierce':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M4 16h24M21 10l7 6-7 6" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 7v18M17 9v14" stroke={stroke} strokeOpacity="0.55" strokeWidth="2" strokeDasharray="3 3" strokeLinecap="round" />
        </svg>
      );
    case 'coil':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="11" stroke={stroke} strokeOpacity="0.45" strokeWidth="1.8" strokeDasharray="4 3" />
          <circle cx="16" cy="16" r="6.5" stroke={stroke} strokeWidth="2.2" />
          <circle cx="16" cy="16" r="2.4" fill={stroke} />
        </svg>
      );
    case 'mag':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M10 5h12v14l-3 8H11l-1-8V5z" fill={stroke} fillOpacity="0.22" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M13 10h6M13 15h6" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'crit':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="10" stroke={stroke} strokeWidth="2.2" />
          <circle cx="16" cy="16" r="3" fill={stroke} />
          <path d="M16 3v5M16 24v5M3 16h5M24 16h5" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'dash':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M4 11h10M7 16h12M4 21h9" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18 9l9 7-9 7V9z" fill={stroke} fillOpacity="0.26" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case 'ricochet':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M4 24L15 8l12 12" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M21 20h6v-6" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="15" cy="8" r="2.8" fill={stroke} />
        </svg>
      );
    case 'multishot':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M5 16h21M5 16l19-8M5 16l19 8" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="26" cy="16" r="2.2" fill={stroke} />
          <circle cx="24" cy="8" r="2.2" fill={stroke} />
          <circle cx="24" cy="24" r="2.2" fill={stroke} />
        </svg>
      );
    case 'nova':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M16 3l3 8 9-2-6 7 6 7-9-2-3 8-3-8-9 2 6-7-6-7 9 2 3-8z" fill={stroke} fillOpacity="0.26" stroke={stroke} strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'sawblade':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <circle cx="16" cy="16" r="7" fill={stroke} fillOpacity="0.24" stroke={stroke} strokeWidth="2.2" />
          <circle cx="16" cy="16" r="2.3" fill={stroke} />
          <path d="M16 3l3 5M28 11l-5 2M26 24l-5-2M16 29l-3-5M4 21l5-2M6 8l5 2" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'execute':
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M7 25L24 8M18 7h7v7" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 9l15 15" stroke={stroke} strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'adrenaline':
    default:
      return (
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path d="M4 17h6l3-9 5 16 3-7h7" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const PerkDraftModal: React.FC<PerkDraftModalProps> = ({
  wave,
  choices,
  cursedChoice,
  ownedCount,
  inRunScrap = 0,
  perkRerollsRemaining = 0,
  onRerollPerks,
  onSelectPerk,
  onSelectCursedPerk,
}) => {
  if (!choices || choices.length === 0) return null;

  const cursedSpec = cursedChoice ? CURSED_PERK_SPECS[cursedChoice] : null;
  const maxKeyLabel = cursedSpec ? 'Keys [1-4]' : 'Keys [1-3]';
  const hasFreeReroll = perkRerollsRemaining > 0;
  const canScrapReroll = inRunScrap >= SCRAP_REROLL_COST;
  const canReroll = Boolean(onRerollPerks) && (hasFreeReroll || canScrapReroll);

  return (
    <div
      data-testid="perk-draft-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="perk-draft-heading"
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5"
      style={{ backgroundColor: 'rgba(6, 9, 15, 0.92)' }}
    >
      <div
        className={`flex max-h-[92dvh] w-full flex-col rounded-2xl border border-amber-500/60 p-4 shadow-[0_0_54px_rgba(245,158,11,0.22)] sm:p-6 ${
          cursedSpec ? 'max-w-5xl' : 'max-w-4xl'
        }`}
        style={{ backgroundColor: '#090D16' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/90 pb-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold tracking-widest text-amber-400 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              <span>Tactical Supply Draft · Wave {wave} Cleared</span>
            </div>
            <h2
              id="perk-draft-heading"
              className="font-display mt-0.5 text-2xl font-extrabold tracking-tight text-white uppercase sm:text-3xl"
            >
              Choose 1 Tactical Perk
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              data-testid="perk-draft-scrap-balance"
              className="font-mono-tabular rounded-lg border border-cyan-500/40 bg-slate-900/90 px-2.5 py-1 text-xs font-bold text-cyan-300 uppercase"
            >
              {inRunScrap} Scrap
            </div>

            {onRerollPerks && (
              <button
                type="button"
                data-testid="reroll-perks-btn"
                disabled={!canReroll}
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (canReroll) onRerollPerks();
                }}
                className={`font-mono-tabular flex min-h-[34px] items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-extrabold tracking-wider uppercase transition-colors ${
                  canReroll
                    ? hasFreeReroll
                      ? 'cursor-pointer border-cyan-400/80 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/35'
                      : 'cursor-pointer border-amber-400/75 bg-amber-500/15 text-amber-200 hover:bg-amber-500/30'
                    : 'cursor-not-allowed border-slate-700/80 bg-slate-900/70 text-slate-500'
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>
                  {hasFreeReroll
                    ? `Reroll [R] (${perkRerollsRemaining} Free)`
                    : `Reroll [R] (${SCRAP_REROLL_COST} Scrap)`}
                </span>
              </button>
            )}

            <div className="font-mono-tabular rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-xs font-bold text-slate-300 uppercase">
              {ownedCount} Owned · {maxKeyLabel}
            </div>
          </div>
        </div>

        <div
          className={`mt-4 grid grid-cols-1 gap-3 overflow-y-auto pr-0.5 ${
            cursedSpec ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
          }`}
        >
          {choices.map((perkId, idx) => {
            const spec = PERK_SPECS[perkId];
            const rarityStyle = PERK_RARITY_STYLES[spec.rarity];
            return (
              <button
                key={perkId}
                type="button"
                data-testid={`perk-card-${perkId}`}
                data-rarity={spec.rarity}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectPerk(perkId);
                }}
                className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-3.5 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985] sm:p-4"
                style={{
                  borderColor: `${rarityStyle.borderHex}99`,
                  backgroundColor: rarityStyle.bgHex,
                  boxShadow: `0 0 28px ${rarityStyle.glowRgba}`,
                }}
              >
                {/* Top rarity accent strip */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 top-0 h-1"
                  style={{ backgroundColor: rarityStyle.borderHex }}
                />

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-extrabold tracking-widest uppercase"
                      style={{
                        backgroundColor: `${rarityStyle.borderHex}26`,
                        color: rarityStyle.badgeTextHex,
                        border: `1px solid ${rarityStyle.borderHex}55`,
                      }}
                    >
                      {rarityStyle.label}
                    </span>
                    <span className="font-mono-tabular rounded border border-slate-700 bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-300 group-hover:border-amber-400/60 group-hover:text-amber-300">
                      [{idx + 1}]
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2.5">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        borderColor: `${spec.accentHex}66`,
                        backgroundColor: `${spec.accentHex}1A`,
                      }}
                    >
                      <PerkSvgIcon iconKey={spec.iconKey} color={spec.accentHex} />
                    </div>
                    <div className="min-w-0">
                      <div
                        className="text-[10px] font-extrabold tracking-wider uppercase"
                        style={{ color: spec.accentHex }}
                      >
                        {spec.tag}
                      </div>
                      <div className="font-display text-base leading-tight font-extrabold tracking-wide text-white uppercase group-hover:text-amber-200 sm:text-lg">
                        {spec.name}
                      </div>
                    </div>
                  </div>

                  {/* Crisp Stat Tags */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {spec.statTags.map((tag) => (
                      <span
                        key={tag}
                        className="font-mono-tabular rounded border border-slate-700/80 bg-slate-950/75 px-1.5 py-0.5 text-[10px] font-bold text-slate-200 uppercase"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {spec.summary}
                  </p>
                </div>

                <div className="mt-3 pt-2">
                  {spec.evolutionHint && (
                    <div className="mb-2.5 flex items-start gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2 py-1.5 text-[10px] font-semibold text-amber-200">
                      <Zap className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
                      <span>{spec.evolutionHint}</span>
                    </div>
                  )}
                  <div
                    className="rounded-lg py-1.5 text-center text-[11px] font-extrabold tracking-wider uppercase transition-colors group-hover:brightness-115"
                    style={{
                      backgroundColor: `${rarityStyle.borderHex}2E`,
                      color: rarityStyle.badgeTextHex,
                      border: `1px solid ${rarityStyle.borderHex}66`,
                    }}
                  >
                    Equip Perk
                  </div>
                </div>
              </button>
            );
          })}

          {cursedSpec && (
            <button
              key={cursedSpec.id}
              type="button"
              data-testid={`cursed-perk-card-${cursedSpec.id}`}
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectCursedPerk(cursedSpec.id);
              }}
              className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-rose-500/75 bg-[#1A0B13] p-3.5 text-left shadow-[0_0_26px_rgba(244,63,94,0.2)] transition-transform duration-150 hover:-translate-y-0.5 hover:border-rose-400 active:scale-[0.985] sm:p-4"
            >
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-1 bg-rose-500"
              />
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded border border-rose-500/50 bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-extrabold tracking-widest text-rose-300 uppercase">
                    <Skull className="h-3 w-3" />
                    <span>Cursed Pact</span>
                  </span>
                  <span className="font-mono-tabular rounded border border-rose-500/50 bg-rose-950 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                    [4]
                  </span>
                </div>

                <div className="font-display mt-3 text-lg font-extrabold tracking-wide text-rose-200 uppercase group-hover:text-white sm:text-xl">
                  {cursedSpec.name}
                </div>

                <div className="mt-2.5 space-y-1.5 text-xs leading-snug">
                  <div className="rounded border border-emerald-500/35 bg-emerald-950/40 px-2 py-1.5 font-semibold text-emerald-300">
                    + {cursedSpec.upside}
                  </div>
                  <div className="rounded border border-rose-500/40 bg-rose-950/60 px-2 py-1.5 font-semibold text-rose-300">
                    - {cursedSpec.downside}
                  </div>
                </div>
              </div>

              <div className="mt-3 pt-2">
                <div className="rounded-lg border border-rose-500/60 bg-rose-500/25 py-1.5 text-center text-[11px] font-extrabold tracking-wider text-rose-200 uppercase transition-colors group-hover:bg-rose-500 group-hover:text-white">
                  Accept Pact
                </div>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

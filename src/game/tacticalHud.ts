import {
  OffscreenIndicator,
  OffscreenIndicatorKind,
  OnboardingHintItem,
  OnboardingProgress,
} from './types';

export interface WorldIndicatorTarget {
  id: string;
  kind: OffscreenIndicatorKind;
  /** Projected NDC x (-1 left .. +1 right); may exceed [-1, 1] when off-screen */
  ndcX: number;
  /** Projected NDC y (-1 bottom .. +1 top); may exceed [-1, 1] when off-screen */
  ndcY: number;
  /** Projected NDC z (> 1 means behind camera) */
  ndcZ: number;
  /** World-space distance from player */
  distance: number;
}

export const ONBOARDING_HINT_DEFS: ReadonlyArray<{
  id: keyof OnboardingProgress;
  keyLabel: string;
  actionLabel: string;
}> = [
  { id: 'moved', keyLabel: 'WASD', actionLabel: 'Move' },
  { id: 'fired', keyLabel: 'LMB', actionLabel: 'Aim / Fire' },
  { id: 'dashed', keyLabel: 'SPACE', actionLabel: 'Dash' },
  { id: 'usedTactical', keyLabel: 'E', actionLabel: 'Tactical' },
  { id: 'usedUltimate', keyLabel: 'Q', actionLabel: 'Ultimate' },
  { id: 'reloaded', keyLabel: 'R', actionLabel: 'Reload' },
];

export function createInitialOnboardingProgress(): OnboardingProgress {
  return {
    moved: false,
    fired: false,
    dashed: false,
    usedTactical: false,
    usedUltimate: false,
    reloaded: false,
  };
}

/**
 * Returns Wave 1-2 frictionless onboarding hints. Once all actions are performed
 * or the player advances past Wave 2, returns an empty list so combat stays clear.
 */
export function getActiveOnboardingHints(
  progress: OnboardingProgress,
  wave: number,
): OnboardingHintItem[] {
  if (wave > 2) return [];
  const items: OnboardingHintItem[] = ONBOARDING_HINT_DEFS.map((def) => ({
    id: def.id,
    keyLabel: def.keyLabel,
    actionLabel: def.actionLabel,
    completed: Boolean(progress[def.id]),
  }));
  const anyPending = items.some((item) => !item.completed);
  return anyPending ? items : [];
}

/**
 * Projects off-screen world targets (Bosses, Supply Drops, Zombies) onto a padded
 * screen-edge perimeter rectangle with exact directional arrow angles.
 */
export function projectOffscreenIndicators(
  targets: readonly WorldIndicatorTarget[],
  maxCount = 6,
  edgeMarginPct = 6,
): OffscreenIndicator[] {
  const results: OffscreenIndicator[] = [];
  const marginNdc = 1 - (edgeMarginPct / 50);

  // Prioritize bosses -> supply drops -> closest zombies
  const priorityRank = (kind: OffscreenIndicatorKind): number => {
    if (kind === 'boss') return 0;
    if (kind === 'supply') return 1;
    return 2;
  };

  const sorted = [...targets].sort((a, b) => {
    const pDiff = priorityRank(a.kind) - priorityRank(b.kind);
    if (pDiff !== 0) return pDiff;
    return a.distance - b.distance;
  });

  for (const t of sorted) {
    if (results.length >= maxCount) break;
    const behind = t.ndcZ > 1;
    let dx = behind ? -t.ndcX : t.ndcX;
    let dy = behind ? -t.ndcY : t.ndcY;

    // On-screen targets do not need an edge arrow
    if (!behind && Math.abs(dx) <= 0.94 && Math.abs(dy) <= 0.92) {
      continue;
    }

    if (Math.abs(dx) < 0.0001 && Math.abs(dy) < 0.0001) {
      dy = -1;
    }

    // Clamp ray onto padded screen perimeter box [-marginNdc, +marginNdc]
    const scaleX = Math.abs(dx) > 0.0001 ? marginNdc / Math.abs(dx) : Infinity;
    const scaleY = Math.abs(dy) > 0.0001 ? marginNdc / Math.abs(dy) : Infinity;
    const scale = Math.min(scaleX, scaleY);

    const clampedX = Math.max(-marginNdc, Math.min(marginNdc, dx * scale));
    const clampedY = Math.max(-marginNdc, Math.min(marginNdc, dy * scale));

    const xPct = Number((((clampedX + 1) * 0.5) * 100).toFixed(2));
    const yPct = Number((((1 - clampedY) * 0.5) * 100).toFixed(2));
    // CSS screen Y points downward, so negate dy for atan2
    const angleDeg = Number(((Math.atan2(-dy, dx) * 180) / Math.PI).toFixed(1));

    results.push({
      id: t.id,
      kind: t.kind,
      xPct,
      yPct,
      angleDeg,
      distance: Math.round(t.distance),
    });
  }

  return results;
}
